from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models import User
from app.schemas.order import (
    CheckoutCreateOrderRequest,
    CouponValidateRequest,
    CouponValidateResponse,
    OrderResponse,
    ReturnRequestBody,
)
from app.services.order_service import OrderService

router = APIRouter(prefix="/orders", tags=["Orders & Checkout"])


@router.post(
    "/coupons/validate",
    response_model=CouponValidateResponse,
    summary="Validate coupon code against order subtotal",
)
def validate_coupon(
    payload: CouponValidateRequest,
    db: Session = Depends(get_db),
) -> CouponValidateResponse:
    return OrderService.validate_coupon(db, payload.code, payload.subtotal)


@router.post(
    "",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create order from current shopping bag",
)
def create_order(
    payload: CheckoutCreateOrderRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderResponse:
    return OrderService.create_order_from_cart(db, current_user, payload)


@router.get("", response_model=list[OrderResponse], summary="List customer orders")
def list_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[OrderResponse]:
    return OrderService.list_user_orders(db, current_user)


@router.get(
    "/{order_number}",
    response_model=OrderResponse,
    summary="Get order details and tracking info",
)
def get_order(
    order_number: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderResponse:
    return OrderService.get_user_order(db, current_user, order_number)


@router.post(
    "/{order_number}/cancel",
    response_model=OrderResponse,
    summary="Cancel an unshipped order",
)
def cancel_order(
    order_number: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderResponse:
    return OrderService.cancel_order(db, current_user, order_number)


@router.post(
    "/{order_number}/return",
    response_model=OrderResponse,
    summary="Submit a return request for a delivered order",
)
def request_return(
    order_number: str,
    payload: ReturnRequestBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderResponse:
    return OrderService.request_return(db, current_user, order_number, payload.reason)
