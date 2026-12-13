import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional

from fastapi import Response
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.exceptions import AppError, NotFoundError
from app.core.security import CART_SESSION_COOKIE
from app.models import (
    Cart,
    CartItem,
    Coupon,
    CustomMeasurement,
    Product,
    ProductVariant,
    User,
    Wishlist,
)
from app.repositories.catalog_repo import CatalogRepository, serialize_product_summary
from app.schemas.cart import (
    CartAddItemRequest,
    CartItemResponse,
    CartResponse,
    CartUpdateItemRequest,
    CartVariantOption,
    WishlistItemResponse,
)
from app.schemas.user import CustomMeasurementResponse


def _effective_variant_price(variant: ProductVariant) -> Decimal:
    base = variant.product.discount_price or variant.product.price
    return base + variant.additional_price


def calculate_coupon_discount(coupon: Coupon, subtotal: Decimal) -> Decimal:
    """Compute validated discount amount for a coupon against a subtotal."""
    now = datetime.now(timezone.utc)
    if not coupon.is_active:
        raise AppError("This coupon is no longer active.")
    if coupon.valid_from and coupon.valid_from.replace(tzinfo=timezone.utc) > now:
        raise AppError("This coupon is not active yet.")
    if coupon.valid_until and coupon.valid_until.replace(tzinfo=timezone.utc) < now:
        raise AppError("This coupon has expired.")
    if coupon.usage_limit is not None and coupon.used_count >= coupon.usage_limit:
        raise AppError("This coupon has reached its redemption limit.")
    if subtotal < coupon.min_order_amount:
        raise AppError(
            f"Minimum order value of ₹{coupon.min_order_amount:,.0f} required for {coupon.code}."
        )

    if coupon.discount_type == "percentage":
        discount = (subtotal * coupon.discount_value) / Decimal("100")
        if coupon.max_discount_amount is not None:
            discount = min(discount, coupon.max_discount_amount)
    else:
        discount = coupon.discount_value

    return min(discount.quantize(Decimal("0.01")), subtotal)


class CartService:
    """Handles persistent customer carts, guest session carts, coupons, and wishlists."""

    @staticmethod
    def _load_cart_query():
        return (
            select(Cart)
            .execution_options(populate_existing=True)
            .options(
                joinedload(Cart.coupon),
                joinedload(Cart.items).joinedload(CartItem.custom_measurement),
                joinedload(Cart.items)
                .joinedload(CartItem.variant)
                .joinedload(ProductVariant.product)
                .joinedload(Product.images),
                joinedload(Cart.items)
                .joinedload(CartItem.variant)
                .joinedload(ProductVariant.product)
                .joinedload(Product.variants)
                .joinedload(ProductVariant.size),
                joinedload(Cart.items)
                .joinedload(CartItem.variant)
                .joinedload(ProductVariant.product)
                .joinedload(Product.variants)
                .joinedload(ProductVariant.color),
                joinedload(Cart.items)
                .joinedload(CartItem.variant)
                .joinedload(ProductVariant.product)
                .joinedload(Product.variants)
                .joinedload(ProductVariant.inventory),
                joinedload(Cart.items)
                .joinedload(CartItem.variant)
                .joinedload(ProductVariant.size),
                joinedload(Cart.items)
                .joinedload(CartItem.variant)
                .joinedload(ProductVariant.color),
                joinedload(Cart.items)
                .joinedload(CartItem.variant)
                .joinedload(ProductVariant.inventory),
            )
        )

    @classmethod
    def _reload_cart_response(cls, db: Session, cart_id: int) -> CartResponse:
        db.expire_all()
        refreshed = db.scalar(cls._load_cart_query().where(Cart.id == cart_id))
        assert refreshed is not None
        return cls.serialize_cart(db, refreshed)

    @classmethod
    def get_or_create_cart(
        cls,
        db: Session,
        user: Optional[User],
        session_id: Optional[str],
        response: Optional[Response] = None,
    ) -> Cart:
        if user:
            cart = db.scalar(cls._load_cart_query().where(Cart.user_id == user.id))
            if not cart:
                cart = Cart(user_id=user.id)
                db.add(cart)
                db.commit()
                cart = db.scalar(cls._load_cart_query().where(Cart.id == cart.id))
            assert cart is not None
            return cart

        sid = session_id or uuid.uuid4().hex
        cart = db.scalar(cls._load_cart_query().where(Cart.session_id == sid))
        if not cart:
            cart = Cart(session_id=sid)
            db.add(cart)
            db.commit()
            cart = db.scalar(cls._load_cart_query().where(Cart.id == cart.id))
        if response is not None and not session_id:
            settings = get_settings()
            response.set_cookie(
                key=CART_SESSION_COOKIE,
                value=sid,
                httponly=True,
                secure=settings.COOKIE_SECURE,
                samesite=settings.COOKIE_SAMESITE,
                max_age=30 * 86400,
                path="/",
            )
        assert cart is not None
        return cart

    @classmethod
    def merge_guest_cart(
        cls, db: Session, user: User, session_id: Optional[str], response: Response
    ) -> None:
        if not session_id:
            return
        guest_cart = db.scalar(
            cls._load_cart_query().where(Cart.session_id == session_id)
        )
        if not guest_cart or not guest_cart.items:
            return

        user_cart = cls.get_or_create_cart(db, user, None)
        if guest_cart.coupon_id and not user_cart.coupon_id:
            user_cart.coupon_id = guest_cart.coupon_id
        for g_item in list(guest_cart.items):
            existing = next(
                (
                    i
                    for i in user_cart.items
                    if i.variant_id == g_item.variant_id
                    and i.custom_measurement_id == g_item.custom_measurement_id
                ),
                None,
            )
            if existing:
                existing.quantity += g_item.quantity
            else:
                db.add(
                    CartItem(
                        cart_id=user_cart.id,
                        variant_id=g_item.variant_id,
                        custom_measurement_id=g_item.custom_measurement_id,
                        quantity=g_item.quantity,
                    )
                )
        db.delete(guest_cart)
        db.commit()
        response.delete_cookie(key=CART_SESSION_COOKIE, path="/")

    @classmethod
    def serialize_cart(cls, db: Session, cart: Cart) -> CartResponse:
        settings = get_settings()
        items_out: list[CartItemResponse] = []
        subtotal = Decimal("0.00")

        for item in cart.items:
            v = item.variant
            p = v.product
            unit_price = _effective_variant_price(v)
            line_total = (unit_price * item.quantity).quantize(Decimal("0.01"))
            subtotal += line_total
            images_sorted = sorted(
                p.images, key=lambda img: (not img.is_primary, img.sort_order)
            )
            primary_img = images_sorted[0].image_url if images_sorted else None
            avail = v.inventory.available_quantity if v.inventory else 0
            variant_options = [
                CartVariantOption(
                    variant_id=pv.id,
                    size_name=pv.size.name,
                    size_code=pv.size.code,
                    color_name=pv.color.name,
                    color_hex=pv.color.hex_code,
                    available_quantity=pv.inventory.available_quantity if pv.inventory else 0,
                )
                for pv in p.variants
                if pv.is_active and pv.size and pv.color
            ]

            items_out.append(
                CartItemResponse(
                    id=item.id,
                    variant_id=v.id,
                    product_id=p.id,
                    product_name=p.name,
                    product_slug=p.slug,
                    primary_image=primary_img,
                    size_name=v.size.name,
                    size_code=v.size.code,
                    color_name=v.color.name,
                    color_hex=v.color.hex_code,
                    unit_price=unit_price,
                    quantity=item.quantity,
                    line_total=line_total,
                    available_quantity=avail,
                    available_variants=variant_options,
                    custom_measurement=(
                        CustomMeasurementResponse.model_validate(item.custom_measurement)
                        if item.custom_measurement
                        else None
                    ),
                )
            )

        discount_amount = Decimal("0.00")
        coupon_code: Optional[str] = None
        if cart.coupon and subtotal > 0:
            try:
                discount_amount = calculate_coupon_discount(cart.coupon, subtotal)
                coupon_code = cart.coupon.code
            except AppError:
                cart.coupon_id = None
                db.commit()

        threshold = Decimal(str(settings.FREE_SHIPPING_THRESHOLD))
        shipping_amount = (
            Decimal("0.00")
            if subtotal == 0 or subtotal >= threshold
            else Decimal(str(settings.STANDARD_SHIPPING_FEE))
        )
        total_amount = max(
            Decimal("0.00"), subtotal - discount_amount + shipping_amount
        ).quantize(Decimal("0.01"))

        return CartResponse(
            id=cart.id,
            items=items_out,
            item_count=sum(i.quantity for i in items_out),
            coupon_code=coupon_code,
            subtotal=subtotal.quantize(Decimal("0.01")),
            discount_amount=discount_amount.quantize(Decimal("0.01")),
            shipping_amount=shipping_amount.quantize(Decimal("0.01")),
            total_amount=total_amount,
            free_shipping_threshold=threshold,
        )

    @classmethod
    def add_item(
        cls,
        db: Session,
        user: Optional[User],
        session_id: Optional[str],
        payload: CartAddItemRequest,
        response: Response,
    ) -> CartResponse:
        variant = db.scalar(
            select(ProductVariant)
            .options(joinedload(ProductVariant.inventory))
            .where(ProductVariant.id == payload.variant_id, ProductVariant.is_active.is_(True))
        )
        if not variant:
            raise NotFoundError("Selected size/color variant not found")

        available = variant.inventory.available_quantity if variant.inventory else 0
        if available < payload.quantity:
            raise AppError(f"Only {available} piece(s) left in stock for this variant.")

        cart = cls.get_or_create_cart(db, user, session_id, response)

        measurement_id = payload.custom_measurement_id
        if payload.custom_measurement is not None:
            cm = CustomMeasurement(
                user_id=user.id if user else None,
                **payload.custom_measurement.model_dump(),
            )
            db.add(cm)
            db.flush()
            measurement_id = cm.id

        existing = db.scalar(
            select(CartItem).where(
                CartItem.cart_id == cart.id,
                CartItem.variant_id == payload.variant_id,
                CartItem.custom_measurement_id == measurement_id,
            )
        )
        if existing:
            new_qty = existing.quantity + payload.quantity
            if new_qty > available:
                raise AppError(f"Cannot exceed available stock ({available} left).")
            existing.quantity = new_qty
        else:
            db.add(
                CartItem(
                    cart_id=cart.id,
                    variant_id=payload.variant_id,
                    custom_measurement_id=measurement_id,
                    quantity=payload.quantity,
                )
            )
        db.commit()
        return cls._reload_cart_response(db, cart.id)

    @classmethod
    def update_item(
        cls,
        db: Session,
        user: Optional[User],
        session_id: Optional[str],
        item_id: int,
        payload: CartUpdateItemRequest,
    ) -> CartResponse:
        cart = cls.get_or_create_cart(db, user, session_id)
        item = db.scalar(
            select(CartItem).where(CartItem.id == item_id, CartItem.cart_id == cart.id)
        )
        if not item:
            raise NotFoundError("Cart item not found")

        target_variant_id = payload.variant_id or item.variant_id
        variant = db.scalar(
            select(ProductVariant)
            .options(joinedload(ProductVariant.inventory))
            .where(ProductVariant.id == target_variant_id, ProductVariant.is_active.is_(True))
        )
        if not variant:
            raise NotFoundError("Selected variant not found")

        target_qty = payload.quantity if payload.quantity is not None else item.quantity
        available = variant.inventory.available_quantity if variant.inventory else 0
        if target_qty > available:
            raise AppError(f"Only {available} piece(s) available in stock.")

        item.variant_id = target_variant_id
        item.quantity = target_qty
        db.commit()
        return cls._reload_cart_response(db, cart.id)

    @classmethod
    def remove_item(
        cls, db: Session, user: Optional[User], session_id: Optional[str], item_id: int
    ) -> CartResponse:
        cart = cls.get_or_create_cart(db, user, session_id)
        item = db.scalar(
            select(CartItem).where(CartItem.id == item_id, CartItem.cart_id == cart.id)
        )
        if not item:
            raise NotFoundError("Cart item not found")
        db.delete(item)
        db.commit()
        return cls._reload_cart_response(db, cart.id)

    @classmethod
    def apply_coupon(
        cls, db: Session, user: Optional[User], session_id: Optional[str], code: str
    ) -> CartResponse:
        cart = cls.get_or_create_cart(db, user, session_id)
        coupon = db.scalar(
            select(Coupon).where(Coupon.code == code.strip().upper())
        )
        if not coupon:
            raise NotFoundError(f"Coupon '{code.strip().upper()}' is not valid.")

        summary = cls.serialize_cart(db, cart)
        calculate_coupon_discount(coupon, summary.subtotal)
        cart.coupon_id = coupon.id
        db.commit()
        return cls._reload_cart_response(db, cart.id)

    @classmethod
    def remove_coupon(
        cls, db: Session, user: Optional[User], session_id: Optional[str]
    ) -> CartResponse:
        cart = cls.get_or_create_cart(db, user, session_id)
        cart.coupon_id = None
        db.commit()
        return cls._reload_cart_response(db, cart.id)

    @staticmethod
    def list_wishlist(db: Session, user: User) -> list[WishlistItemResponse]:
        entries = list(
            db.scalars(
                select(Wishlist)
                .options(
                    joinedload(Wishlist.product).joinedload(Product.category),
                    joinedload(Wishlist.product).joinedload(Product.images),
                    joinedload(Wishlist.product)
                    .joinedload(Product.variants)
                    .joinedload(ProductVariant.color),
                    joinedload(Wishlist.product)
                    .joinedload(Product.variants)
                    .joinedload(ProductVariant.size),
                    joinedload(Wishlist.product)
                    .joinedload(Product.variants)
                    .joinedload(ProductVariant.inventory),
                )
                .where(Wishlist.user_id == user.id)
                .order_by(Wishlist.created_at.desc())
            )
            .unique()
            .all()
        )
        return [
            WishlistItemResponse(
                id=entry.id,
                product=serialize_product_summary(entry.product),
            )
            for entry in entries
            if entry.product and entry.product.is_active
        ]

    @staticmethod
    def toggle_wishlist(db: Session, user: User, product_id: int) -> dict[str, bool]:
        product = CatalogRepository.get_product_by_id(db, product_id)
        if not product or not product.is_active:
            raise NotFoundError("Product not found")

        existing = db.scalar(
            select(Wishlist).where(
                Wishlist.user_id == user.id, Wishlist.product_id == product_id
            )
        )
        if existing:
            db.delete(existing)
            db.commit()
            return {"wishlisted": False}

        db.add(Wishlist(user_id=user.id, product_id=product_id))
        db.commit()
        return {"wishlisted": True}
