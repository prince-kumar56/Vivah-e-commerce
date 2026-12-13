from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Cookie, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import CART_SESSION_COOKIE
from app.middleware.auth import get_optional_user
from app.models import User
from app.schemas.catalog import ProductSummaryResponse
from app.services.recommendation_service import RecommendationService

router = APIRouter(prefix="/recommendations", tags=["Smart Recommendations"])


@router.get(
    "/trending",
    response_model=list[ProductSummaryResponse],
    summary="Detect trending bridal and occasion couture",
)
def get_trending(
    limit: int = Query(default=8, ge=1, le=20),
    db: Session = Depends(get_db),
) -> list[ProductSummaryResponse]:
    return RecommendationService.get_trending(db, limit=limit)


@router.get(
    "/personalized",
    response_model=list[ProductSummaryResponse],
    summary="Get personalized product recommendations",
)
def get_personalized(
    limit: int = Query(default=8, ge=1, le=20),
    current_user: Optional[User] = Depends(get_optional_user),
    vc_cart_session: Optional[str] = Cookie(default=None, alias=CART_SESSION_COOKIE),
    db: Session = Depends(get_db),
) -> list[ProductSummaryResponse]:
    return RecommendationService.get_personalized(
        db, current_user, vc_cart_session, limit=limit
    )


@router.get(
    "/recently-viewed",
    response_model=list[ProductSummaryResponse],
    summary="Get recently viewed products",
)
def get_recently_viewed(
    limit: int = Query(default=8, ge=1, le=20),
    current_user: Optional[User] = Depends(get_optional_user),
    vc_cart_session: Optional[str] = Cookie(default=None, alias=CART_SESSION_COOKIE),
    db: Session = Depends(get_db),
) -> list[ProductSummaryResponse]:
    return RecommendationService.get_recently_viewed(
        db, current_user, vc_cart_session, limit=limit
    )


@router.get(
    "/occasion/{occasion}",
    response_model=list[ProductSummaryResponse],
    summary="Occasion-based outfit recommendations",
)
def discover_by_occasion(
    occasion: str,
    limit: int = Query(default=8, ge=1, le=20),
    db: Session = Depends(get_db),
) -> list[ProductSummaryResponse]:
    return RecommendationService.discover_by_occasion(db, occasion, limit=limit)


@router.get(
    "/budget",
    response_model=list[ProductSummaryResponse],
    summary="Budget-based product discovery",
)
def discover_by_budget(
    max_budget: Decimal = Query(..., gt=0),
    min_budget: Decimal = Query(default=Decimal("0"), ge=0),
    limit: int = Query(default=8, ge=1, le=20),
    db: Session = Depends(get_db),
) -> list[ProductSummaryResponse]:
    return RecommendationService.discover_by_budget(
        db, max_budget=max_budget, min_budget=min_budget, limit=limit
    )
