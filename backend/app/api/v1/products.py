from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Cookie, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import CART_SESSION_COOKIE
from app.middleware.auth import get_current_user, get_optional_user
from app.models import User
from app.schemas.catalog import (
    FilterMetadataResponse,
    ProductDetailResponse,
    ProductListResponse,
    ProductSummaryResponse,
    ReviewCreate,
    ReviewResponse,
)
from app.services.catalog_service import CatalogService
from app.services.recommendation_service import RecommendationService

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("", response_model=ProductListResponse, summary="List, search, filter, and sort products")
def list_products(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    occasion: Optional[str] = Query(default=None),
    color: Optional[str] = Query(default=None),
    fabric: Optional[str] = Query(default=None),
    size: Optional[str] = Query(default=None),
    embroidery_type: Optional[str] = Query(default=None),
    designer: Optional[str] = Query(default=None),
    availability: Optional[str] = Query(default=None),
    rating_min: Optional[float] = Query(default=None, ge=0, le=5),
    price_min: Optional[Decimal] = Query(default=None, ge=0),
    price_max: Optional[Decimal] = Query(default=None, ge=0),
    featured: Optional[bool] = Query(default=None),
    bestseller: Optional[bool] = Query(default=None),
    new_arrival: Optional[bool] = Query(default=None),
    trending: Optional[bool] = Query(default=None),
    sort: str = Query(default="featured"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
) -> ProductListResponse:
    return CatalogService.list_products(
        db,
        category_slug=category,
        search=search,
        occasion=occasion,
        color=color,
        fabric=fabric,
        size=size,
        embroidery_type=embroidery_type,
        designer=designer,
        availability=availability,
        rating_min=rating_min,
        price_min=price_min,
        price_max=price_max,
        featured=featured,
        bestseller=bestseller,
        new_arrival=new_arrival,
        trending=trending,
        sort=sort,
        page=page,
        limit=limit,
    )


@router.get(
    "/filters",
    response_model=FilterMetadataResponse,
    summary="Get available filter options and price bounds",
)
def get_filter_metadata(db: Session = Depends(get_db)) -> FilterMetadataResponse:
    return CatalogService.get_filter_metadata(db)


@router.get("/{slug}", response_model=ProductDetailResponse, summary="Get product detail by slug")
def get_product_detail(
    slug: str,
    current_user: Optional[User] = Depends(get_optional_user),
    vc_cart_session: Optional[str] = Cookie(default=None, alias=CART_SESSION_COOKIE),
    db: Session = Depends(get_db),
) -> ProductDetailResponse:
    detail = CatalogService.get_product_detail(db, slug)
    RecommendationService.record_product_view(current_user, vc_cart_session, detail.id)
    return detail


@router.post(
    "/{slug}/reviews",
    response_model=ReviewResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a product review",
)
def create_review(
    slug: str,
    payload: ReviewCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReviewResponse:
    return CatalogService.create_review(db, slug, current_user, payload)


@router.get(
    "/{slug}/recommendations",
    response_model=dict[str, list[ProductSummaryResponse]],
    summary="Get related products and frequently bought together suggestions",
)
def get_product_recommendations(
    slug: str,
    db: Session = Depends(get_db),
) -> dict[str, list[ProductSummaryResponse]]:
    return RecommendationService.get_related_and_fbt(db, slug)
