import math
from decimal import Decimal
from typing import Optional

from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.models import (
    Category,
    Color,
    Inventory,
    Product,
    ProductVariant,
    Review,
    Size,
)
from app.schemas.catalog import (
    CategoryResponse,
    ColorResponse,
    FilterMetadataResponse,
    ProductDetailResponse,
    ProductImageResponse,
    ProductListResponse,
    ProductSummaryResponse,
    ProductVariantResponse,
    ReviewResponse,
    SizeResponse,
)


def serialize_product_summary(product: Product) -> ProductSummaryResponse:
    """Convert an ORM Product (with images, category, variants loaded) into ProductSummaryResponse."""
    images_sorted = sorted(product.images, key=lambda img: (not img.is_primary, img.sort_order))
    primary_img = images_sorted[0].image_url if images_sorted else None

    unique_colors: dict[int, ColorResponse] = {}
    unique_sizes: dict[int, SizeResponse] = {}
    in_stock = False

    for variant in product.variants:
        if not variant.is_active:
            continue
        if variant.color:
            unique_colors[variant.color.id] = ColorResponse.model_validate(variant.color)
        if variant.size:
            unique_sizes[variant.size.id] = SizeResponse.model_validate(variant.size)
        if variant.inventory and variant.inventory.available_quantity > 0:
            in_stock = True

    sorted_sizes = sorted(unique_sizes.values(), key=lambda s: s.sort_order)

    return ProductSummaryResponse(
        id=product.id,
        name=product.name,
        slug=product.slug,
        sku=product.sku,
        designer_name=product.designer_name,
        occasion=product.occasion,
        fabric=product.fabric,
        embroidery_type=product.embroidery_type,
        short_description=product.short_description,
        price=product.price,
        discount_price=product.discount_price,
        is_featured=product.is_featured,
        is_bestseller=product.is_bestseller,
        is_new_arrival=product.is_new_arrival,
        is_trending=product.is_trending,
        is_customizable=product.is_customizable,
        rating_avg=product.rating_avg,
        rating_count=product.rating_count,
        in_stock=in_stock,
        category=CategoryResponse.model_validate(product.category),
        primary_image=primary_img,
        images=[ProductImageResponse.model_validate(img) for img in images_sorted],
        colors=list(unique_colors.values()),
        sizes=sorted_sizes,
    )


def serialize_product_detail(product: Product) -> ProductDetailResponse:
    """Convert a fully loaded ORM Product into ProductDetailResponse."""
    summary = serialize_product_summary(product)
    variants = [
        ProductVariantResponse(
            id=v.id,
            sku=v.sku,
            size=SizeResponse.model_validate(v.size),
            color=ColorResponse.model_validate(v.color),
            additional_price=v.additional_price,
            available_quantity=v.inventory.available_quantity if v.inventory else 0,
            is_active=v.is_active,
        )
        for v in product.variants
        if v.is_active
    ]
    reviews = [
        ReviewResponse(
            id=r.id,
            user_name=r.user.full_name if r.user else "Verified Bride",
            rating=r.rating,
            title=r.title,
            comment=r.comment,
            is_verified_purchase=r.is_verified_purchase,
            created_at=r.created_at,
        )
        for r in sorted(product.reviews, key=lambda rev: rev.created_at, reverse=True)
    ]
    return ProductDetailResponse(
        **summary.model_dump(),
        description=product.description,
        care_instructions=product.care_instructions,
        delivery_estimate=product.delivery_estimate,
        return_policy=product.return_policy,
        view_count=product.view_count,
        variants=variants,
        reviews=reviews,
    )


class CatalogRepository:
    """Encapsulates SQLAlchemy queries for categories, products, and filter metadata."""

    @staticmethod
    def _base_product_query():
        return select(Product).options(
            joinedload(Product.category),
            joinedload(Product.images),
            joinedload(Product.variants).joinedload(ProductVariant.size),
            joinedload(Product.variants).joinedload(ProductVariant.color),
            joinedload(Product.variants).joinedload(ProductVariant.inventory),
        )

    @staticmethod
    def list_categories(db: Session) -> list[Category]:
        return list(
            db.scalars(
                select(Category)
                .where(Category.is_active.is_(True))
                .order_by(Category.display_order, Category.id)
            ).all()
        )

    @staticmethod
    def get_category_by_slug(db: Session, slug: str) -> Optional[Category]:
        return db.scalar(
            select(Category).where(Category.slug == slug, Category.is_active.is_(True))
        )

    @classmethod
    def list_products(
        cls,
        db: Session,
        *,
        category_slug: Optional[str] = None,
        search: Optional[str] = None,
        occasion: Optional[str] = None,
        color: Optional[str] = None,
        fabric: Optional[str] = None,
        size: Optional[str] = None,
        embroidery_type: Optional[str] = None,
        designer: Optional[str] = None,
        availability: Optional[str] = None,
        rating_min: Optional[float] = None,
        price_min: Optional[Decimal] = None,
        price_max: Optional[Decimal] = None,
        featured: Optional[bool] = None,
        bestseller: Optional[bool] = None,
        new_arrival: Optional[bool] = None,
        trending: Optional[bool] = None,
        sort: str = "featured",
        page: int = 1,
        limit: int = 12,
        include_inactive: bool = False,
    ) -> ProductListResponse:
        stmt = cls._base_product_query()

        if not include_inactive:
            stmt = stmt.where(Product.is_active.is_(True))

        if category_slug:
            stmt = stmt.join(Product.category).where(Category.slug == category_slug)

        if search:
            term = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    Product.name.ilike(term),
                    Product.short_description.ilike(term),
                    Product.designer_name.ilike(term),
                    Product.occasion.ilike(term),
                    Product.fabric.ilike(term),
                    Product.embroidery_type.ilike(term),
                )
            )

        if occasion:
            stmt = stmt.where(func.lower(Product.occasion) == occasion.strip().lower())
        if fabric:
            stmt = stmt.where(func.lower(Product.fabric) == fabric.strip().lower())
        if embroidery_type:
            stmt = stmt.where(
                func.lower(Product.embroidery_type) == embroidery_type.strip().lower()
            )
        if designer:
            stmt = stmt.where(func.lower(Product.designer_name) == designer.strip().lower())
        if rating_min is not None:
            stmt = stmt.where(Product.rating_avg >= Decimal(str(rating_min)))

        effective_price = func.coalesce(Product.discount_price, Product.price)
        if price_min is not None:
            stmt = stmt.where(effective_price >= price_min)
        if price_max is not None:
            stmt = stmt.where(effective_price <= price_max)

        if featured is not None:
            stmt = stmt.where(Product.is_featured.is_(featured))
        if bestseller is not None:
            stmt = stmt.where(Product.is_bestseller.is_(bestseller))
        if new_arrival is not None:
            stmt = stmt.where(Product.is_new_arrival.is_(new_arrival))
        if trending is not None:
            stmt = stmt.where(Product.is_trending.is_(trending))

        if color:
            color_subq = (
                select(ProductVariant.product_id)
                .join(Color, ProductVariant.color_id == Color.id)
                .where(func.lower(Color.name) == color.strip().lower())
            )
            stmt = stmt.where(Product.id.in_(color_subq))

        if size:
            size_subq = (
                select(ProductVariant.product_id)
                .join(Size, ProductVariant.size_id == Size.id)
                .where(
                    or_(
                        func.lower(Size.code) == size.strip().lower(),
                        func.lower(Size.name) == size.strip().lower(),
                    )
                )
            )
            stmt = stmt.where(Product.id.in_(size_subq))

        if availability == "in_stock":
            stock_subq = (
                select(ProductVariant.product_id)
                .join(Inventory, ProductVariant.id == Inventory.variant_id)
                .where((Inventory.quantity - Inventory.reserved_quantity) > 0)
            )
            stmt = stmt.where(Product.id.in_(stock_subq))

        sort_map = {
            "featured": (desc(Product.is_featured), desc(Product.created_at)),
            "newest": (desc(Product.created_at),),
            "price_asc": (asc(effective_price),),
            "price_desc": (desc(effective_price),),
            "rating": (desc(Product.rating_avg), desc(Product.rating_count)),
            "bestselling": (desc(Product.is_bestseller), desc(Product.view_count)),
        }
        order_clauses = sort_map.get(sort, sort_map["featured"])
        stmt = stmt.order_by(*order_clauses)

        # Count distinct matching IDs safely
        all_rows = list(db.scalars(stmt).unique().all())
        total = len(all_rows)
        total_pages = max(1, math.ceil(total / limit))
        offset = (page - 1) * limit
        page_rows = all_rows[offset : offset + limit]

        return ProductListResponse(
            items=[serialize_product_summary(p) for p in page_rows],
            total=total,
            page=page,
            limit=limit,
            total_pages=total_pages,
        )

    @classmethod
    def get_product_by_slug(cls, db: Session, slug: str) -> Optional[Product]:
        return db.scalar(
            cls._base_product_query()
            .options(joinedload(Product.reviews).joinedload(Review.user))
            .where(Product.slug == slug, Product.is_active.is_(True))
        )

    @classmethod
    def get_product_by_id(cls, db: Session, product_id: int) -> Optional[Product]:
        return db.scalar(
            cls._base_product_query()
            .options(joinedload(Product.reviews).joinedload(Review.user))
            .where(Product.id == product_id)
        )

    @staticmethod
    def get_filter_metadata(db: Session) -> FilterMetadataResponse:
        occasions = sorted(
            {
                row
                for row in db.scalars(
                    select(Product.occasion).where(Product.is_active.is_(True))
                ).all()
            }
        )
        fabrics = sorted(
            {
                row
                for row in db.scalars(
                    select(Product.fabric).where(Product.is_active.is_(True))
                ).all()
            }
        )
        embroidery_types = sorted(
            {
                row
                for row in db.scalars(
                    select(Product.embroidery_type).where(Product.is_active.is_(True))
                ).all()
            }
        )
        designers = sorted(
            {
                row
                for row in db.scalars(
                    select(Product.designer_name).where(Product.is_active.is_(True))
                ).all()
            }
        )
        colors = [
            ColorResponse.model_validate(c)
            for c in db.scalars(select(Color).order_by(Color.name)).all()
        ]
        sizes = [
            SizeResponse.model_validate(s)
            for s in db.scalars(select(Size).order_by(Size.sort_order)).all()
        ]
        min_max = db.execute(
            select(
                func.min(func.coalesce(Product.discount_price, Product.price)),
                func.max(func.coalesce(Product.discount_price, Product.price)),
            ).where(Product.is_active.is_(True))
        ).first()

        price_min = min_max[0] if min_max and min_max[0] is not None else Decimal("0.00")
        price_max = min_max[1] if min_max and min_max[1] is not None else Decimal("200000.00")

        return FilterMetadataResponse(
            occasions=occasions,
            fabrics=fabrics,
            embroidery_types=embroidery_types,
            designers=designers,
            colors=colors,
            sizes=sizes,
            price_min=price_min,
            price_max=price_max,
        )
