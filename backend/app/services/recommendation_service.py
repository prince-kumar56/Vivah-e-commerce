from collections import defaultdict, deque
from decimal import Decimal
from typing import Optional

from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.core.redis import get_redis_client
from app.models import (
    Category,
    Order,
    OrderItem,
    Product,
    ProductRecommendation,
    ProductVariant,
    User,
    Wishlist,
)
from app.repositories.catalog_repo import CatalogRepository, serialize_product_summary
from app.schemas.catalog import ProductSummaryResponse

_recently_viewed_memory: dict[str, deque[int]] = defaultdict(lambda: deque(maxlen=12))


class RecommendationService:
    """Modular recommendation engine using product metadata, interactions, and order signals."""

    @staticmethod
    def _viewer_key(user: Optional[User], session_id: Optional[str]) -> Optional[str]:
        if user:
            return f"recent:user:{user.id}"
        if session_id:
            return f"recent:sess:{session_id}"
        return None

    @classmethod
    def record_product_view(
        cls, user: Optional[User], session_id: Optional[str], product_id: int
    ) -> None:
        key = cls._viewer_key(user, session_id)
        if not key:
            return

        client = get_redis_client()
        if client is not None:
            try:
                client.lrem(key, 0, str(product_id))
                client.lpush(key, str(product_id))
                client.ltrim(key, 0, 11)
                client.expire(key, 86400 * 14)
                return
            except Exception:
                pass

        bucket = _recently_viewed_memory[key]
        if product_id in bucket:
            bucket.remove(product_id)
        bucket.appendleft(product_id)

    @classmethod
    def get_recently_viewed(
        cls,
        db: Session,
        user: Optional[User],
        session_id: Optional[str],
        limit: int = 8,
    ) -> list[ProductSummaryResponse]:
        key = cls._viewer_key(user, session_id)
        if not key:
            return []

        ids: list[int] = []
        client = get_redis_client()
        if client is not None:
            try:
                raw_ids = client.lrange(key, 0, limit - 1)
                ids = [int(x) for x in raw_ids]
            except Exception:
                ids = []
        if not ids:
            ids = list(_recently_viewed_memory.get(key, []))[:limit]

        if not ids:
            return []

        products = list(
            db.scalars(
                CatalogRepository._base_product_query().where(
                    Product.id.in_(ids), Product.is_active.is_(True)
                )
            )
            .unique()
            .all()
        )
        by_id = {p.id: p for p in products}
        return [
            serialize_product_summary(by_id[pid])
            for pid in ids
            if pid in by_id
        ]

    @staticmethod
    def get_related_and_fbt(
        db: Session, product_slug: str, limit: int = 4
    ) -> dict[str, list[ProductSummaryResponse]]:
        product = db.scalar(
            select(Product).where(Product.slug == product_slug, Product.is_active.is_(True))
        )
        if not product:
            return {"related": [], "frequently_bought_together": []}

        # 1. Explicit curated recommendations
        recs = list(
            db.scalars(
                select(ProductRecommendation)
                .where(ProductRecommendation.product_id == product.id)
                .order_by(desc(ProductRecommendation.score))
            ).all()
        )
        related_ids = [
            r.recommended_product_id for r in recs if r.relation_type == "related"
        ]
        fbt_ids = [
            r.recommended_product_id
            for r in recs
            if r.relation_type == "frequently_bought_together"
        ]

        # 2. Metadata fallback for related (same occasion or category)
        if len(related_ids) < limit:
            fallback_related = list(
                db.scalars(
                    select(Product.id)
                    .where(
                        Product.is_active.is_(True),
                        Product.id != product.id,
                        (Product.category_id == product.category_id)
                        | (Product.occasion == product.occasion),
                    )
                    .order_by(desc(Product.is_bestseller), desc(Product.rating_avg))
                    .limit(limit)
                ).all()
            )
            for pid in fallback_related:
                if pid not in related_ids and len(related_ids) < limit:
                    related_ids.append(pid)

        # 3. Complementary fallback for FBT (accessories / jewellery)
        if len(fbt_ids) < 2:
            complementary = list(
                db.scalars(
                    select(Product.id)
                    .join(Category, Product.category_id == Category.id)
                    .where(
                        Product.is_active.is_(True),
                        Product.id != product.id,
                        Category.slug.in_(["bridal-accessories", "wedding-jewellery"]),
                    )
                    .limit(3)
                ).all()
            )
            for pid in complementary:
                if pid not in fbt_ids and len(fbt_ids) < 3:
                    fbt_ids.append(pid)

        all_ids = set(related_ids + fbt_ids)
        products = (
            list(
                db.scalars(
                    CatalogRepository._base_product_query().where(
                        Product.id.in_(all_ids), Product.is_active.is_(True)
                    )
                )
                .unique()
                .all()
            )
            if all_ids
            else []
        )
        by_id = {p.id: serialize_product_summary(p) for p in products}

        return {
            "related": [by_id[i] for i in related_ids if i in by_id][:limit],
            "frequently_bought_together": [by_id[i] for i in fbt_ids if i in by_id][:3],
        }

    @staticmethod
    def get_trending(db: Session, limit: int = 8) -> list[ProductSummaryResponse]:
        products = list(
            db.scalars(
                CatalogRepository._base_product_query()
                .where(Product.is_active.is_(True))
                .order_by(
                    desc(Product.is_trending),
                    desc(Product.view_count),
                    desc(Product.is_bestseller),
                    desc(Product.rating_avg),
                )
                .limit(limit)
            )
            .unique()
            .all()
        )
        return [serialize_product_summary(p) for p in products]

    @classmethod
    def get_personalized(
        cls,
        db: Session,
        user: Optional[User],
        session_id: Optional[str],
        limit: int = 8,
    ) -> list[ProductSummaryResponse]:
        preferred_occasions: set[str] = set()
        preferred_categories: set[int] = set()
        exclude_ids: set[int] = set()

        recent = cls.get_recently_viewed(db, user, session_id, limit=6)
        for p in recent:
            preferred_occasions.add(p.occasion)
            preferred_categories.add(p.category.id)
            exclude_ids.add(p.id)

        if user:
            wishlisted = list(
                db.scalars(
                    select(Product)
                    .join(Wishlist, Wishlist.product_id == Product.id)
                    .where(Wishlist.user_id == user.id)
                ).all()
            )
            for p in wishlisted:
                preferred_occasions.add(p.occasion)
                preferred_categories.add(p.category_id)
                exclude_ids.add(p.id)

            ordered = list(
                db.scalars(
                    select(Product)
                    .join(ProductVariant, ProductVariant.product_id == Product.id)
                    .join(OrderItem, OrderItem.variant_id == ProductVariant.id)
                    .join(Order, Order.id == OrderItem.order_id)
                    .where(Order.user_id == user.id)
                ).all()
            )
            for p in ordered:
                preferred_occasions.add(p.occasion)
                preferred_categories.add(p.category_id)

        if preferred_occasions or preferred_categories:
            candidates = list(
                db.scalars(
                    CatalogRepository._base_product_query()
                    .where(
                        Product.is_active.is_(True),
                        ~Product.id.in_(exclude_ids) if exclude_ids else True,
                        (Product.occasion.in_(preferred_occasions))
                        | (Product.category_id.in_(preferred_categories)),
                    )
                    .order_by(desc(Product.is_featured), desc(Product.rating_avg))
                    .limit(limit)
                )
                .unique()
                .all()
            )
            if candidates:
                return [serialize_product_summary(p) for p in candidates]

        return cls.get_trending(db, limit=limit)

    @staticmethod
    def discover_by_occasion(
        db: Session, occasion: str, limit: int = 8
    ) -> list[ProductSummaryResponse]:
        products = list(
            db.scalars(
                CatalogRepository._base_product_query()
                .where(
                    Product.is_active.is_(True),
                    func.lower(Product.occasion) == occasion.strip().lower(),
                )
                .order_by(desc(Product.is_featured), desc(Product.rating_avg))
                .limit(limit)
            )
            .unique()
            .all()
        )
        return [serialize_product_summary(p) for p in products]

    @staticmethod
    def discover_by_budget(
        db: Session, max_budget: Decimal, min_budget: Decimal = Decimal("0"), limit: int = 8
    ) -> list[ProductSummaryResponse]:
        effective = func.coalesce(Product.discount_price, Product.price)
        products = list(
            db.scalars(
                CatalogRepository._base_product_query()
                .where(
                    Product.is_active.is_(True),
                    effective >= min_budget,
                    effective <= max_budget,
                )
                .order_by(desc(Product.is_bestseller), desc(Product.rating_avg))
                .limit(limit)
            )
            .unique()
            .all()
        )
        return [serialize_product_summary(p) for p in products]
