from collections import defaultdict
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import NotFoundError
from app.models import (
    Inventory,
    Notification,
    Order,
    Product,
    ProductVariant,
    Role,
    User,
)
from app.schemas.admin import (
    AdminAnalyticsResponse,
    AdminCustomerResponse,
    AdminInventoryUpdateRequest,
    AdminOrderUpdateRequest,
    BestsellerPoint,
    CategorySalesPoint,
    LowStockAlertItem,
    MonthlySalesPoint,
)
from app.schemas.order import OrderResponse
from app.services.order_service import OrderService, serialize_order


class AdminService:
    """Admin analytics, order lifecycle management, inventory, and customer administration."""

    @staticmethod
    def get_analytics(db: Session) -> AdminAnalyticsResponse:
        orders = list(
            db.scalars(
                select(Order).options(joinedload(Order.items)).order_by(Order.created_at)
            )
            .unique()
            .all()
        )
        non_cancelled = [o for o in orders if o.status not in ("cancelled", "refunded")]
        total_revenue = sum((o.total_amount for o in non_cancelled), Decimal("0.00"))
        total_orders = len(orders)
        pending_orders = sum(
            1 for o in orders if o.status in ("pending", "confirmed", "tailored", "shipped")
        )
        completed_orders = sum(1 for o in orders if o.status == "delivered")

        total_customers = int(
            db.scalar(
                select(func.count(User.id))
                .join(Role, User.role_id == Role.id)
                .where(Role.name == "customer")
            )
            or 0
        )
        total_products = int(
            db.scalar(select(func.count(Product.id)).where(Product.is_active.is_(True)))
            or 0
        )

        # Low-stock variants
        inventories = list(
            db.scalars(
                select(Inventory)
                .options(
                    joinedload(Inventory.variant).joinedload(ProductVariant.product),
                    joinedload(Inventory.variant).joinedload(ProductVariant.size),
                    joinedload(Inventory.variant).joinedload(ProductVariant.color),
                )
            ).all()
        )
        low_stock_items: list[LowStockAlertItem] = []
        for inv in inventories:
            v = inv.variant
            if not v or not v.product or not v.product.is_active:
                continue
            if inv.available_quantity <= inv.low_stock_threshold:
                low_stock_items.append(
                    LowStockAlertItem(
                        variant_id=v.id,
                        sku=v.sku,
                        product_name=v.product.name,
                        size=v.size.code if v.size else "-",
                        color=v.color.name if v.color else "-",
                        available_quantity=inv.available_quantity,
                        low_stock_threshold=inv.low_stock_threshold,
                    )
                )

        # Monthly sales aggregation
        monthly_map: dict[str, dict] = defaultdict(
            lambda: {"revenue": Decimal("0.00"), "orders": 0}
        )
        for o in non_cancelled:
            month_key = o.created_at.strftime("%Y-%m")
            monthly_map[month_key]["revenue"] += o.total_amount
            monthly_map[month_key]["orders"] += 1
        monthly_sales = [
            MonthlySalesPoint(
                month=k,
                revenue=v["revenue"].quantize(Decimal("0.01")),
                orders=v["orders"],
            )
            for k, v in sorted(monthly_map.items())
        ]

        # Category-wise sales & Bestsellers
        variant_ids = {oi.variant_id for o in non_cancelled for oi in o.items}
        variant_lookup: dict[int, ProductVariant] = {}
        if variant_ids:
            variants = list(
                db.scalars(
                    select(ProductVariant)
                    .options(
                        joinedload(ProductVariant.product).joinedload(Product.category)
                    )
                    .where(ProductVariant.id.in_(variant_ids))
                ).all()
            )
            variant_lookup = {v.id: v for v in variants}

        cat_map: dict[str, dict] = defaultdict(
            lambda: {"revenue": Decimal("0.00"), "units": 0}
        )
        prod_map: dict[int, dict] = {}
        for o in non_cancelled:
            for oi in o.items:
                v = variant_lookup.get(oi.variant_id)
                if not v or not v.product:
                    continue
                cat_name = v.product.category.name if v.product.category else "Other"
                cat_map[cat_name]["revenue"] += oi.line_total
                cat_map[cat_name]["units"] += oi.quantity

                pid = v.product.id
                if pid not in prod_map:
                    prod_map[pid] = {
                        "product_id": pid,
                        "name": v.product.name,
                        "sku": v.product.sku,
                        "units": 0,
                        "revenue": Decimal("0.00"),
                    }
                prod_map[pid]["units"] += oi.quantity
                prod_map[pid]["revenue"] += oi.line_total

        category_sales = [
            CategorySalesPoint(
                category=k,
                revenue=v["revenue"].quantize(Decimal("0.01")),
                units_sold=v["units"],
            )
            for k, v in sorted(
                cat_map.items(), key=lambda kv: kv[1]["revenue"], reverse=True
            )
        ]

        bestselling_products = [
            BestsellerPoint(
                product_id=v["product_id"],
                name=v["name"],
                sku=v["sku"],
                units_sold=v["units"],
                revenue=v["revenue"].quantize(Decimal("0.01")),
            )
            for v in sorted(prod_map.values(), key=lambda x: x["units"], reverse=True)[
                :8
            ]
        ]

        return AdminAnalyticsResponse(
            total_revenue=total_revenue.quantize(Decimal("0.01")),
            total_orders=total_orders,
            total_customers=total_customers,
            total_products=total_products,
            pending_orders=pending_orders,
            completed_orders=completed_orders,
            low_stock_count=len(low_stock_items),
            low_stock_products=low_stock_items[:15],
            monthly_sales=monthly_sales,
            category_sales=category_sales,
            bestselling_products=bestselling_products,
        )

    @staticmethod
    def list_all_orders(db: Session) -> list[OrderResponse]:
        orders = list(
            db.scalars(
                OrderService._load_order_query().order_by(Order.created_at.desc())
            )
            .unique()
            .all()
        )
        return [serialize_order(o) for o in orders]

    @staticmethod
    def update_order(
        db: Session, order_id: int, payload: AdminOrderUpdateRequest
    ) -> OrderResponse:
        order = db.scalar(
            OrderService._load_order_query().where(Order.id == order_id)
        )
        if not order:
            raise NotFoundError("Order not found")

        previous_status = order.status
        if payload.status:
            order.status = payload.status
            if payload.status in ("cancelled", "refunded") and previous_status not in (
                "cancelled",
                "refunded",
            ):
                for item in order.items:
                    variant = db.scalar(
                        select(ProductVariant)
                        .options(joinedload(ProductVariant.inventory))
                        .where(ProductVariant.id == item.variant_id)
                    )
                    if variant and variant.inventory:
                        variant.inventory.quantity += item.quantity
                if payload.status == "refunded":
                    order.payment_status = "refunded"

        if payload.payment_status:
            order.payment_status = payload.payment_status
        if payload.tracking_number is not None:
            order.tracking_number = payload.tracking_number
        if payload.carrier_name is not None:
            order.carrier_name = payload.carrier_name
        if payload.notes is not None:
            order.notes = payload.notes

        db.add(
            Notification(
                user_id=order.user_id,
                channel="in_app",
                title=f"Order {order.order_number} Updated",
                message=f"Your order status is now '{order.status.replace('_', ' ')}'.",
            )
        )
        db.commit()
        refreshed = db.scalar(
            OrderService._load_order_query().where(Order.id == order.id)
        )
        assert refreshed is not None
        return serialize_order(refreshed)

    @staticmethod
    def list_customers(db: Session) -> list[AdminCustomerResponse]:
        users = list(
            db.scalars(
                select(User)
                .options(joinedload(User.role), joinedload(User.orders))
                .order_by(User.created_at.desc())
            )
            .unique()
            .all()
        )
        result: list[AdminCustomerResponse] = []
        for u in users:
            valid_orders = [
                o for o in u.orders if o.status not in ("cancelled", "refunded")
            ]
            spent = sum((o.total_amount for o in valid_orders), Decimal("0.00"))
            result.append(
                AdminCustomerResponse(
                    id=u.id,
                    email=u.email,
                    full_name=u.full_name,
                    phone=u.phone,
                    role=u.role.name if u.role else "customer",
                    is_active=u.is_active,
                    orders_count=len(u.orders),
                    total_spent=spent.quantize(Decimal("0.01")),
                    created_at=u.created_at,
                )
            )
        return result

    @staticmethod
    def set_customer_active(
        db: Session, user_id: int, is_active: bool
    ) -> AdminCustomerResponse:
        user = db.scalar(
            select(User)
            .options(joinedload(User.role), joinedload(User.orders))
            .where(User.id == user_id)
        )
        if not user:
            raise NotFoundError("Customer not found")
        user.is_active = is_active
        db.commit()

        valid_orders = [
            o for o in user.orders if o.status not in ("cancelled", "refunded")
        ]
        spent = sum((o.total_amount for o in valid_orders), Decimal("0.00"))
        return AdminCustomerResponse(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            phone=user.phone,
            role=user.role.name if user.role else "customer",
            is_active=user.is_active,
            orders_count=len(user.orders),
            total_spent=spent.quantize(Decimal("0.01")),
            created_at=user.created_at,
        )

    @staticmethod
    def list_customer_orders(db: Session, user_id: int) -> list[OrderResponse]:
        user = db.scalar(select(User).where(User.id == user_id))
        if not user:
            raise NotFoundError("Customer not found")
        orders = list(
            db.scalars(
                OrderService._load_order_query()
                .where(Order.user_id == user_id)
                .order_by(Order.created_at.desc())
            )
            .unique()
            .all()
        )
        return [serialize_order(o) for o in orders]

    @staticmethod
    def update_variant_inventory(
        db: Session, variant_id: int, payload: AdminInventoryUpdateRequest
    ) -> dict:
        inv = db.scalar(select(Inventory).where(Inventory.variant_id == variant_id))
        if not inv:
            raise NotFoundError("Variant inventory record not found")
        inv.quantity = payload.quantity
        if payload.low_stock_threshold is not None:
            inv.low_stock_threshold = payload.low_stock_threshold
        db.commit()
        return {
            "variant_id": variant_id,
            "quantity": inv.quantity,
            "available_quantity": inv.available_quantity,
            "low_stock_threshold": inv.low_stock_threshold,
        }
