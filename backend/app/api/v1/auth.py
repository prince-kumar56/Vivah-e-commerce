from typing import Optional

from fastapi import APIRouter, Cookie, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import CART_SESSION_COOKIE, REFRESH_COOKIE_NAME
from app.middleware.auth import get_current_user
from app.models import User
from app.schemas.auth import (
    AuthMessageResponse,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserResponse,
)
from app.services.auth_service import AuthService, serialize_user
from app.services.cart_service import CartService

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=AuthMessageResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new customer account",
)
def register(
    payload: RegisterRequest,
    response: Response,
    vc_cart_session: Optional[str] = Cookie(default=None, alias=CART_SESSION_COOKIE),
    db: Session = Depends(get_db),
) -> AuthMessageResponse:
    result = AuthService.register(db, payload, response)
    if result.user and vc_cart_session:
        # Merge guest cart if user registered with items in bag
        user = db.get(User, result.user.id)
        if user:
            CartService.merge_guest_cart(db, user, vc_cart_session, response)
    return result


@router.post(
    "/login",
    response_model=AuthMessageResponse,
    summary="Authenticate user and set HTTP-only JWT cookies",
)
def login(
    payload: LoginRequest,
    response: Response,
    vc_cart_session: Optional[str] = Cookie(default=None, alias=CART_SESSION_COOKIE),
    db: Session = Depends(get_db),
) -> AuthMessageResponse:
    user, result = AuthService.login(db, payload, response)
    if vc_cart_session:
        CartService.merge_guest_cart(db, user, vc_cart_session, response)
    return result


@router.post(
    "/refresh",
    response_model=AuthMessageResponse,
    summary="Refresh access token using HTTP-only refresh cookie",
)
def refresh(
    response: Response,
    vc_refresh_token: Optional[str] = Cookie(default=None, alias=REFRESH_COOKIE_NAME),
    db: Session = Depends(get_db),
) -> AuthMessageResponse:
    return AuthService.refresh_session(db, vc_refresh_token, response)


@router.post(
    "/logout",
    response_model=AuthMessageResponse,
    summary="Sign out and clear HTTP-only JWT cookies",
)
def logout(response: Response) -> AuthMessageResponse:
    return AuthService.logout(response)


@router.get("/me", response_model=UserResponse, summary="Get authenticated user profile")
def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return serialize_user(current_user)


@router.post(
    "/forgot-password",
    response_model=AuthMessageResponse,
    summary="Request password reset instructions",
)
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> AuthMessageResponse:
    return AuthService.forgot_password(db, payload.email)


@router.post(
    "/reset-password",
    response_model=AuthMessageResponse,
    summary="Reset password with a valid reset token",
)
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> AuthMessageResponse:
    return AuthService.reset_password(db, payload)
