from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.middleware.auth import get_current_user
from app.models import User
from app.schemas.cart import WishlistItemResponse, WishlistToggleRequest
from app.services.cart_service import CartService

router = APIRouter(prefix="/wishlist", tags=["Wishlist"])


@router.get("", response_model=list[WishlistItemResponse], summary="Get customer wishlist")
def list_wishlist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[WishlistItemResponse]:
    return CartService.list_wishlist(db, current_user)


@router.post("/toggle", summary="Add or remove product from wishlist")
def toggle_wishlist(
    payload: WishlistToggleRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    return CartService.toggle_wishlist(db, current_user, payload.product_id)
