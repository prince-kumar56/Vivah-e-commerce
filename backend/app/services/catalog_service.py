import re
from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError
from app.core.redis import cache_delete_prefix, cache_get_json, cache_set_json
from app.models import (
    Category,
    Color,
    Inventory,
    Order,
    OrderItem,
    Product,
    ProductImage,
    ProductVariant,
    Review,
    Size,
    User,
)
from app.repositories.catalog_repo import (
    CatalogRepository,
    serialize_product_detail,
)
from app.schemas.catalog import (
    CategoryCreate,
    CategoryResponse,
    FilterMetadataResponse,
    ProductCreate,
    ProductDetailResponse,
    ProductListResponse,
    ProductUpdate,
    ReviewCreate,
    ReviewResponse,
)


def _slugify(value: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9\s-]", "", value.strip().lower())
    return re.sub(r"[\s_-]+", "-", cleaned).strip("-")


class CatalogService:
    """Business logic for catalog discovery, product reviews, and admin catalog ops."""

    @staticmethod
    def list_categories(db: Session) -> list[CategoryResponse]:
        cached = cache_get_json("catalog:categories")
        if cached:
            return [CategoryResponse(**item) for item in cached]

        categories = [
            CategoryResponse.model_validate(c)
            for c in CatalogRepository.list_categories(db)
        ]
        cache_set_json(
            "catalog:categories", [c.model_dump() for c in categories], ttl_seconds=600
        )
        return categories

    @staticmethod
    def get_category_by_slug(db: Session, slug: str) -> CategoryResponse:
        cat = CatalogRepository.get_category_by_slug(db, slug)
        if not cat:
            raise NotFoundError(f"Category '{slug}' not found")
        return CategoryResponse.model_validate(cat)

    @staticmethod
    def create_category(db: Session, payload: CategoryCreate) -> CategoryResponse:
        existing = db.scalar(
            select(Category).where(
                (Category.slug == payload.slug) | (Category.name == payload.name)
            )
        )
        if existing:
            raise ConflictError("Category with this name or slug already exists")
        cat = Category(**payload.model_dump(), is_active=True)
        db.add(cat)
        db.commit()
        db.refresh(cat)
        cache_delete_prefix("catalog:")
        return CategoryResponse.model_validate(cat)

    @staticmethod
    def list_products(db: Session, **filters) -> ProductListResponse:
        return CatalogRepository.list_products(db, **filters)

    @staticmethod
    def get_product_detail(db: Session, slug: str) -> ProductDetailResponse:
        product = CatalogRepository.get_product_by_slug(db, slug)
        if not product:
            raise NotFoundError(f"Product '{slug}' not found")
        product.view_count += 1
        db.commit()
        refreshed = CatalogRepository.get_product_by_slug(db, slug)
        assert refreshed is not None
        return serialize_product_detail(refreshed)

    @staticmethod
    def get_filter_metadata(db: Session) -> FilterMetadataResponse:
        return CatalogRepository.get_filter_metadata(db)

    @staticmethod
    def create_review(
        db: Session, product_slug: str, user: User, payload: ReviewCreate
    ) -> ReviewResponse:
        product = db.scalar(
            select(Product).where(Product.slug == product_slug, Product.is_active.is_(True))
        )
        if not product:
            raise NotFoundError("Product not found")

        existing = db.scalar(
            select(Review).where(
                Review.product_id == product.id, Review.user_id == user.id
            )
        )
        if existing:
            raise ConflictError("You have already reviewed this couture piece")

        verified_purchase = (
            db.scalar(
                select(OrderItem.id)
                .join(Order, OrderItem.order_id == Order.id)
                .join(ProductVariant, OrderItem.variant_id == ProductVariant.id)
                .where(
                    Order.user_id == user.id,
                    Order.payment_status == "paid",
                    ProductVariant.product_id == product.id,
                )
            )
            is not None
        )

        review = Review(
            product_id=product.id,
            user_id=user.id,
            rating=payload.rating,
            title=payload.title.strip(),
            comment=payload.comment.strip(),
            is_verified_purchase=verified_purchase,
        )
        db.add(review)
        db.flush()

        agg = db.execute(
            select(func.avg(Review.rating), func.count(Review.id)).where(
                Review.product_id == product.id
            )
        ).first()
        if agg:
            product.rating_avg = Decimal(str(round(float(agg[0] or 0), 2)))
            product.rating_count = int(agg[1] or 0)

        db.commit()
        db.refresh(review)
        return ReviewResponse(
            id=review.id,
            user_name=user.full_name,
            rating=review.rating,
            title=review.title,
            comment=review.comment,
            is_verified_purchase=review.is_verified_purchase,
            created_at=review.created_at,
        )

    @staticmethod
    def create_product(db: Session, payload: ProductCreate) -> ProductDetailResponse:
        category = db.scalar(select(Category).where(Category.id == payload.category_id))
        if not category:
            raise NotFoundError("Category not found")

        slug = payload.slug or _slugify(payload.name)
        if db.scalar(select(Product).where(Product.slug == slug)):
            slug = f"{slug}-{int(datetime.now(timezone.utc).timestamp())}"
        if db.scalar(select(Product).where(Product.sku == payload.sku)):
            raise ConflictError(f"SKU '{payload.sku}' already exists")

        product = Product(
            category_id=payload.category_id,
            name=payload.name,
            slug=slug,
            sku=payload.sku,
            designer_name=payload.designer_name,
            occasion=payload.occasion,
            fabric=payload.fabric,
            embroidery_type=payload.embroidery_type,
            short_description=payload.short_description,
            description=payload.description,
            care_instructions=payload.care_instructions,
            delivery_estimate=payload.delivery_estimate,
            return_policy=payload.return_policy,
            price=payload.price,
            discount_price=payload.discount_price,
            is_customizable=payload.is_customizable,
            is_featured=payload.is_featured,
            is_bestseller=payload.is_bestseller,
            is_new_arrival=payload.is_new_arrival,
            is_trending=payload.is_trending,
            is_active=True,
        )
        db.add(product)
        db.flush()

        for idx, url in enumerate(payload.image_urls):
            db.add(
                ProductImage(
                    product_id=product.id,
                    image_url=url,
                    alt_text=f"{product.name} image {idx + 1}",
                    is_primary=(idx == 0),
                    sort_order=idx,
                )
            )

        if payload.variants:
            for v in payload.variants:
                size = db.scalar(select(Size).where(Size.id == v.size_id))
                color = db.scalar(select(Color).where(Color.id == v.color_id))
                if not size or not color:
                    raise NotFoundError("Invalid size_id or color_id for variant")
                variant_sku = v.sku or f"{product.sku}-{color.name[:3].upper()}-{size.code}"
                variant = ProductVariant(
                    product_id=product.id,
                    size_id=size.id,
                    color_id=color.id,
                    sku=variant_sku,
                    additional_price=v.additional_price,
                    is_active=True,
                )
                db.add(variant)
                db.flush()
                db.add(
                    Inventory(
                        variant_id=variant.id,
                        quantity=v.quantity,
                        reserved_quantity=0,
                        low_stock_threshold=v.low_stock_threshold,
                    )
                )
        else:
            # Create a sensible default variant so every admin-created product is purchasable
            default_size = db.scalar(select(Size).order_by(Size.sort_order))
            default_color = db.scalar(select(Color).order_by(Color.id))
            if default_size and default_color:
                variant = ProductVariant(
                    product_id=product.id,
                    size_id=default_size.id,
                    color_id=default_color.id,
                    sku=f"{product.sku}-DEFAULT",
                    additional_price=Decimal("0.00"),
                    is_active=True,
                )
                db.add(variant)
                db.flush()
                db.add(
                    Inventory(
                        variant_id=variant.id,
                        quantity=10,
                        reserved_quantity=0,
                        low_stock_threshold=3,
                    )
                )

        db.commit()
        cache_delete_prefix("catalog:")
        created = CatalogRepository.get_product_by_id(db, product.id)
        assert created is not None
        return serialize_product_detail(created)

    @staticmethod
    def update_product(
        db: Session, product_id: int, payload: ProductUpdate
    ) -> ProductDetailResponse:
        product = CatalogRepository.get_product_by_id(db, product_id)
        if not product:
            raise NotFoundError("Product not found")

        update_data = payload.model_dump(exclude_unset=True)
        image_urls: Optional[list[str]] = update_data.pop("image_urls", None)

        for field, value in update_data.items():
            setattr(product, field, value)

        if image_urls is not None:
            for img in list(product.images):
                db.delete(img)
            db.flush()
            for idx, url in enumerate(image_urls):
                db.add(
                    ProductImage(
                        product_id=product.id,
                        image_url=url,
                        alt_text=f"{product.name} image {idx + 1}",
                        is_primary=(idx == 0),
                        sort_order=idx,
                    )
                )

        db.commit()
        cache_delete_prefix("catalog:")
        updated = CatalogRepository.get_product_by_id(db, product.id)
        assert updated is not None
        return serialize_product_detail(updated)

    @staticmethod
    def delete_product(db: Session, product_id: int) -> None:
        product = db.scalar(select(Product).where(Product.id == product_id))
        if not product:
            raise NotFoundError("Product not found")
        product.is_active = False
        db.commit()
        cache_delete_prefix("catalog:")
