import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.exceptions import AppError, ForbiddenError, NotFoundError
from app.models import (
    Address,
    Cart,
    Coupon,
    Notification,
    Order,
    OrderItem,
    ProductVariant,
    User,
)
from app.schemas.order import (
    CheckoutCreateOrderRequest,
    CouponValidateResponse,
    OrderItemResponse,
    OrderResponse,
    PaymentResponse,
)
from app.services.cart_service import (
    CartService,
    _effective_variant_price,
    calculate_coupon_discount,
)


def serialize_order(order: Order) -> OrderResponse:
    return OrderResponse(
        id=order.id,
        order_number=order.order_number,
        status=order.status,
        payment_status=order.payment_status,
        subtotal=order.subtotal,
        discount_amount=order.discount_amount,
        shipping_amount=order.shipping_amount,
        total_amount=order.total_amount,
        shipping_address=order.shipping_address,
        billing_address=order.billing_address,
        tracking_number=order.tracking_number,
        carrier_name=order.carrier_name,
        notes=order.notes,
        return_reason=order.return_reason,
        items=[
            OrderItemResponse(
                id=i.id,
                variant_id=i.variant_id,
                product_name=i.product_name,
                variant_label=i.variant_label,
                unit_price=i.unit_price,
                quantity=i.quantity,
                line_total=i.line_total,
                custom_measurements_snapshot=i.custom_measurements_snapshot,
            )
            for i in order.items
        ],
        payments=[
            PaymentResponse(
                id=p.id,
                gateway=p.gateway,
                razorpay_order_id=p.razorpay_order_id,
                razorpay_payment_id=p.razorpay_payment_id,
                amount=p.amount,
                currency=p.currency,
                status=p.status,
                created_at=p.created_at,
            )
            for p in order.payments
        ],
        created_at=order.created_at,
        updated_at=order.updated_at,
    )


def _address_to_snapshot(addr: Address) -> dict:
    return {
        "label": addr.label,
        "recipient_name": addr.recipient_name,
        "phone": addr.phone,
        "line1": addr.line1,
        "line2": addr.line2,
        "city": addr.city,
        "state": addr.state,
        "postal_code": addr.postal_code,
        "country": addr.country,
        "landmark": addr.landmark,
    }


class OrderService:
    """Transactional order creation, tracking, cancellation, and return requests."""

    @staticmethod
    def _load_order_query():
        return select(Order).options(
            joinedload(Order.items),
            joinedload(Order.payments),
        )

    @staticmethod
    def validate_coupon(
        db: Session, code: str, subtotal: Decimal
    ) -> CouponValidateResponse:
        coupon = db.scalar(
            select(Coupon).where(Coupon.code == code.strip().upper())
        )
        if not coupon:
            return CouponValidateResponse(
                valid=False,
                code=code.strip().upper(),
                description="",
                discount_amount=Decimal("0.00"),
                message="Invalid coupon code.",
            )
        try:
            discount = calculate_coupon_discount(coupon, subtotal)
            return CouponValidateResponse(
                valid=True,
                code=coupon.code,
                description=coupon.description,
                discount_amount=discount,
                message=f"Coupon applied: ₹{discount:,.0f} savings",
            )
        except AppError as exc:
            return CouponValidateResponse(
                valid=False,
                code=coupon.code,
                description=coupon.description,
                discount_amount=Decimal("0.00"),
                message=exc.message,
            )

    @classmethod
    def create_order_from_cart(
        cls, db: Session, user: User, payload: CheckoutCreateOrderRequest
    ) -> OrderResponse:
        settings = get_settings()
        cart = db.scalar(CartService._load_cart_query().where(Cart.user_id == user.id))
        if not cart or not cart.items:
            raise AppError("Your shopping bag is empty.")

        # Resolve shipping address
        if payload.shipping_address_id:
            ship_obj = db.scalar(
                select(Address).where(
                    Address.id == payload.shipping_address_id,
                    Address.user_id == user.id,
                )
            )
            if not ship_obj:
                raise NotFoundError("Selected shipping address not found")
            shipping_snapshot = _address_to_snapshot(ship_obj)
        elif payload.shipping_address:
            shipping_snapshot = payload.shipping_address.model_dump()
        else:
            raise AppError("Please provide a shipping address.")

        # Resolve billing address
        if payload.same_as_shipping:
            billing_snapshot = dict(shipping_snapshot)
        elif payload.billing_address_id:
            bill_obj = db.scalar(
                select(Address).where(
                    Address.id == payload.billing_address_id,
                    Address.user_id == user.id,
                )
            )
            if not bill_obj:
                raise NotFoundError("Selected billing address not found")
            billing_snapshot = _address_to_snapshot(bill_obj)
        elif payload.billing_address:
            billing_snapshot = payload.billing_address.model_dump()
        else:
            billing_snapshot = dict(shipping_snapshot)

        subtotal = Decimal("0.00")
        order_items_to_create: list[OrderItem] = []

        # Validate inventory and compute authoritative unit pricing
        for item in cart.items:
            variant = item.variant
            if not variant.is_active or not variant.product.is_active:
                raise AppError(f"'{variant.product.name}' is no longer available.")
            inv = variant.inventory
            if not inv or inv.available_quantity < item.quantity:
                raise AppError(
                    f"Insufficient stock for {variant.product.name} ({variant.size.code}, {variant.color.name})."
                )

            inv.quantity -= item.quantity
            unit_price = _effective_variant_price(variant)
            line_total = (unit_price * item.quantity).quantize(Decimal("0.01"))
            subtotal += line_total

            measurement_snapshot = None
            if item.custom_measurement:
                cm = item.custom_measurement
                measurement_snapshot = {
                    "profile_name": cm.profile_name,
                    "unit": cm.unit,
                    "bust": float(cm.bust) if cm.bust is not None else None,
                    "waist": float(cm.waist) if cm.waist is not None else None,
                    "hip": float(cm.hip) if cm.hip is not None else None,
                    "shoulder": float(cm.shoulder) if cm.shoulder is not None else None,
                    "lehenga_length": float(cm.lehenga_length)
                    if cm.lehenga_length is not None
                    else None,
                    "sleeve_length": float(cm.sleeve_length)
                    if cm.sleeve_length is not None
                    else None,
                    "blouse_notes": cm.blouse_notes,
                }

            order_items_to_create.append(
                OrderItem(
                    variant_id=variant.id,
                    product_name=variant.product.name,
                    variant_label=f"{variant.color.name} / {variant.size.name}",
                    unit_price=unit_price,
                    quantity=item.quantity,
                    line_total=line_total,
                    custom_measurements_snapshot=measurement_snapshot,
                )
            )

        # Resolve coupon
        coupon_obj: Coupon | None = cart.coupon
        if payload.coupon_code:
            coupon_obj = db.scalar(
                select(Coupon).where(Coupon.code == payload.coupon_code.strip().upper())
            )
            if not coupon_obj:
                raise NotFoundError("Invalid coupon code.")

        discount_amount = Decimal("0.00")
        if coupon_obj:
            discount_amount = calculate_coupon_discount(coupon_obj, subtotal)
            coupon_obj.used_count += 1

        threshold = Decimal(str(settings.FREE_SHIPPING_THRESHOLD))
        shipping_amount = (
            Decimal("0.00")
            if subtotal >= threshold
            else Decimal(str(settings.STANDARD_SHIPPING_FEE))
        )
        total_amount = max(
            Decimal("0.00"), subtotal - discount_amount + shipping_amount
        ).quantize(Decimal("0.01"))

        order_number = f"VC-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
        order = Order(
            order_number=order_number,
            user_id=user.id,
            coupon_id=coupon_obj.id if coupon_obj else None,
            status="pending",
            payment_status="pending",
            subtotal=subtotal.quantize(Decimal("0.01")),
            discount_amount=discount_amount.quantize(Decimal("0.01")),
            shipping_amount=shipping_amount.quantize(Decimal("0.01")),
            total_amount=total_amount,
            shipping_address=shipping_snapshot,
            billing_address=billing_snapshot,
            notes=payload.notes,
        )
        db.add(order)
        db.flush()

        for oi in order_items_to_create:
            oi.order_id = order.id
            db.add(oi)

        # Clear cart items & coupon
        for ci in list(cart.items):
            db.delete(ci)
        cart.coupon_id = None

        db.add(
            Notification(
                user_id=user.id,
                channel="in_app",
                title=f"Order {order_number} Placed",
                message="Thank you for shopping with Vivaah Couture. Complete payment to begin artisan tailoring.",
            )
        )

        db.commit()
        created = db.scalar(cls._load_order_query().where(Order.id == order.id))
        assert created is not None
        return serialize_order(created)

    @classmethod
    def list_user_orders(cls, db: Session, user: User) -> list[OrderResponse]:
        orders = list(
            db.scalars(
                cls._load_order_query()
                .where(Order.user_id == user.id)
                .order_by(Order.created_at.desc())
            )
            .unique()
            .all()
        )
        return [serialize_order(o) for o in orders]

    @classmethod
    def get_user_order(
        cls, db: Session, user: User, order_number: str
    ) -> OrderResponse:
        order = db.scalar(
            cls._load_order_query().where(Order.order_number == order_number)
        )
        if not order:
            raise NotFoundError("Order not found")
        if order.user_id != user.id and (not user.role or user.role.name != "admin"):
            raise ForbiddenError("You do not have access to this order")
        return serialize_order(order)

    @classmethod
    def cancel_order(
        cls, db: Session, user: User, order_number: str
    ) -> OrderResponse:
        order = db.scalar(
            cls._load_order_query().where(Order.order_number == order_number)
        )
        if not order:
            raise NotFoundError("Order not found")
        if order.user_id != user.id:
            raise ForbiddenError("You do not have access to this order")
        if order.status in ("shipped", "delivered", "cancelled", "refunded"):
            raise AppError(f"Order cannot be cancelled while in '{order.status}' state.")

        # Restore stock
        for item in order.items:
            variant = db.scalar(
                select(ProductVariant)
                .options(joinedload(ProductVariant.inventory))
                .where(ProductVariant.id == item.variant_id)
            )
            if variant and variant.inventory:
                variant.inventory.quantity += item.quantity

        order.status = "cancelled"
        if order.payment_status == "paid":
            order.payment_status = "refunded"
        db.commit()
        refreshed = db.scalar(cls._load_order_query().where(Order.id == order.id))
        assert refreshed is not None
        return serialize_order(refreshed)

    @classmethod
    def request_return(
        cls, db: Session, user: User, order_number: str, reason: str
    ) -> OrderResponse:
        order = db.scalar(
            cls._load_order_query().where(Order.order_number == order_number)
        )
        if not order:
            raise NotFoundError("Order not found")
        if order.user_id != user.id:
            raise ForbiddenError("You do not have access to this order")
        if order.status != "delivered":
            raise AppError("Return requests are available only for delivered orders.")

        order.status = "return_requested"
        order.return_reason = reason.strip()
        db.add(
            Notification(
                user_id=user.id,
                channel="in_app",
                title=f"Return Requested for {order.order_number}",
                message="Our concierge team will review your return request within 24 hours.",
            )
        )
        db.commit()
        refreshed = db.scalar(cls._load_order_query().where(Order.id == order.id))
        assert refreshed is not None
        return serialize_order(refreshed)
