from typing import Optional

from fastapi import APIRouter, Cookie, Depends, Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import CART_SESSION_COOKIE
from app.middleware.auth import get_optional_user
from app.models import User
from app.schemas.cart import (
    CartAddItemRequest,
    CartApplyCouponRequest,
    CartResponse,
    CartUpdateItemRequest,
)
from app.services.cart_service import CartService

router = APIRouter(prefix="/cart", tags=["Shopping Cart"])


@router.get("", response_model=CartResponse, summary="Get current shopping bag")
def get_cart(
    response: Response,
    current_user: Optional[User] = Depends(get_optional_user),
    vc_cart_session: Optional[str] = Cookie(default=None, alias=CART_SESSION_COOKIE),
    db: Session = Depends(get_db),
) -> CartResponse:
    cart = CartService.get_or_create_cart(db, current_user, vc_cart_session, response)
    return CartService.serialize_cart(db, cart)


@router.post("/items", response_model=CartResponse, summary="Add product variant to bag")
def add_cart_item(
    payload: CartAddItemRequest,
    response: Response,
    current_user: Optional[User] = Depends(get_optional_user),
    vc_cart_session: Optional[str] = Cookie(default=None, alias=CART_SESSION_COOKIE),
    db: Session = Depends(get_db),
) -> CartResponse:
    return CartService.add_item(db, current_user, vc_cart_session, payload, response)


@router.patch("/items/{item_id}", response_model=CartResponse, summary="Update bag item quantity or variant")
def update_cart_item(
    item_id: int,
    payload: CartUpdateItemRequest,
    current_user: Optional[User] = Depends(get_optional_user),
    vc_cart_session: Optional[str] = Cookie(default=None, alias=CART_SESSION_COOKIE),
    db: Session = Depends(get_db),
) -> CartResponse:
    return CartService.update_item(db, current_user, vc_cart_session, item_id, payload)


@router.delete("/items/{item_id}", response_model=CartResponse, summary="Remove item from bag")
def remove_cart_item(
    item_id: int,
    current_user: Optional[User] = Depends(get_optional_user),
    vc_cart_session: Optional[str] = Cookie(default=None, alias=CART_SESSION_COOKIE),
    db: Session = Depends(get_db),
) -> CartResponse:
    return CartService.remove_item(db, current_user, vc_cart_session, item_id)


@router.post("/coupon", response_model=CartResponse, summary="Apply discount coupon to bag")
def apply_coupon(
    payload: CartApplyCouponRequest,
    current_user: Optional[User] = Depends(get_optional_user),
    vc_cart_session: Optional[str] = Cookie(default=None, alias=CART_SESSION_COOKIE),
    db: Session = Depends(get_db),
) -> CartResponse:
    return CartService.apply_coupon(db, current_user, vc_cart_session, payload.code)


@router.delete("/coupon", response_model=CartResponse, summary="Remove coupon from bag")
def remove_coupon(
    current_user: Optional[User] = Depends(get_optional_user),
    vc_cart_session: Optional[str] = Cookie(default=None, alias=CART_SESSION_COOKIE),
    db: Session = Depends(get_db),
) -> CartResponse:
    return CartService.remove_coupon(db, current_user, vc_cart_session)
