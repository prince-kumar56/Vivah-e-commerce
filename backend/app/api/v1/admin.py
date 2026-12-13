from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import require_admin
from app.models import Color, Size, User
from app.repositories.catalog_repo import CatalogRepository
from app.schemas.admin import (
    AdminAnalyticsResponse,
    AdminCustomerResponse,
    AdminCustomerStatusUpdate,
    AdminInventoryUpdateRequest,
    AdminOrderUpdateRequest,
)
from app.schemas.catalog import (
    CategoryCreate,
    CategoryResponse,
    ColorResponse,
    ProductCreate,
    ProductDetailResponse,
    ProductListResponse,
    ProductUpdate,
    SizeResponse,
)
from app.schemas.order import OrderResponse
from app.services.admin_service import AdminService
from app.services.catalog_service import CatalogService
from app.services.storage_service import save_validated_product_image

router = APIRouter(
    prefix="/admin",
    tags=["Admin Dashboard"],
    dependencies=[Depends(require_admin)],
)


@router.get(
    "/analytics",
    response_model=AdminAnalyticsResponse,
    summary="Get revenue, orders, low-stock, and sales chart analytics",
)
def get_analytics(db: Session = Depends(get_db)) -> AdminAnalyticsResponse:
    return AdminService.get_analytics(db)


@router.get(
    "/attributes",
    summary="Get sizes, colors, and categories for admin product management",
)
def get_attributes(db: Session = Depends(get_db)) -> dict:
    sizes = [
        SizeResponse.model_validate(s)
        for s in db.scalars(select(Size).order_by(Size.sort_order)).all()
    ]
    colors = [
        ColorResponse.model_validate(c)
        for c in db.scalars(select(Color).order_by(Color.name)).all()
    ]
    categories = CatalogService.list_categories(db)
    return {"sizes": sizes, "colors": colors, "categories": categories}


@router.get(
    "/products",
    response_model=ProductListResponse,
    summary="List all products including inactive for admin",
)
def admin_list_products(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=25, ge=1, le=100),
    db: Session = Depends(get_db),
) -> ProductListResponse:
    return CatalogRepository.list_products(
        db, page=page, limit=limit, include_inactive=True
    )


@router.post(
    "/products",
    response_model=ProductDetailResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new couture product",
)
def admin_create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
) -> ProductDetailResponse:
    return CatalogService.create_product(db, payload)


@router.put(
    "/products/{product_id}",
    response_model=ProductDetailResponse,
    summary="Update product details or pricing",
)
def admin_update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
) -> ProductDetailResponse:
    return CatalogService.update_product(db, product_id, payload)


@router.delete(
    "/products/{product_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Archive (soft delete) a product",
)
def admin_delete_product(
    product_id: int,
    db: Session = Depends(get_db),
) -> None:
    CatalogService.delete_product(db, product_id)


@router.post(
    "/products/upload-image",
    summary="Safely validate and upload a product image",
)
async def admin_upload_image(
    file: UploadFile = File(...),
    _admin: User = Depends(require_admin),
) -> dict[str, str]:
    url = await save_validated_product_image(file)
    return {"image_url": url}


@router.post(
    "/categories",
    response_model=CategoryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new category",
)
def admin_create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db),
) -> CategoryResponse:
    return CatalogService.create_category(db, payload)


@router.put(
    "/inventory/{variant_id}",
    summary="Update variant inventory quantity and threshold",
)
def admin_update_inventory(
    variant_id: int,
    payload: AdminInventoryUpdateRequest,
    db: Session = Depends(get_db),
) -> dict:
    return AdminService.update_variant_inventory(db, variant_id, payload)


@router.get(
    "/orders",
    response_model=list[OrderResponse],
    summary="List all customer orders",
)
def admin_list_orders(db: Session = Depends(get_db)) -> list[OrderResponse]:
    return AdminService.list_all_orders(db)


@router.patch(
    "/orders/{order_id}",
    response_model=OrderResponse,
    summary="Update order status, payment status, or shipping tracking",
)
def admin_update_order(
    order_id: int,
    payload: AdminOrderUpdateRequest,
    db: Session = Depends(get_db),
) -> OrderResponse:
    return AdminService.update_order(db, order_id, payload)


@router.get(
    "/customers",
    response_model=list[AdminCustomerResponse],
    summary="List registered customers and order metrics",
)
def admin_list_customers(db: Session = Depends(get_db)) -> list[AdminCustomerResponse]:
    return AdminService.list_customers(db)


@router.patch(
    "/customers/{user_id}/status",
    response_model=AdminCustomerResponse,
    summary="Activate or deactivate a customer account",
)
def admin_update_customer_status(
    user_id: int,
    payload: AdminCustomerStatusUpdate,
    db: Session = Depends(get_db),
) -> AdminCustomerResponse:
    return AdminService.set_customer_active(db, user_id, payload.is_active)


@router.get(
    "/customers/{user_id}/orders",
    response_model=list[OrderResponse],
    summary="View order history for a specific customer",
)
def admin_customer_orders(
    user_id: int,
    db: Session = Depends(get_db),
) -> list[OrderResponse]:
    return AdminService.list_customer_orders(db, user_id)
