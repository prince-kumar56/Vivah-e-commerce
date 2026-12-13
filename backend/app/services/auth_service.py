from typing import Optional

from fastapi import Response
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ConflictError, NotFoundError, UnauthorizedError
from app.core.security import (
    clear_auth_cookies,
    create_access_token,
    create_password_reset_token,
    create_refresh_token,
    decode_token,
    hash_password,
    set_auth_cookies,
    verify_password,
)
from app.models import Notification, Role, User
from app.schemas.auth import (
    AuthMessageResponse,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserResponse,
)


def serialize_user(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        phone=user.phone,
        role=user.role.name if user.role else "customer",
        is_active=user.is_active,
        is_verified=user.is_verified,
        created_at=user.created_at,
    )


class AuthService:
    """Handles registration, login, token rotation, logout, and password recovery."""

    @staticmethod
    def register(
        db: Session, payload: RegisterRequest, response: Response
    ) -> AuthMessageResponse:
        normalized_email = payload.email.strip().lower()
        if db.scalar(select(User).where(User.email == normalized_email)):
            raise ConflictError("An account with this email already exists")

        customer_role = db.scalar(select(Role).where(Role.name == "customer"))
        if not customer_role:
            customer_role = Role(name="customer", description="Storefront shopper")
            db.add(customer_role)
            db.flush()

        user = User(
            role_id=customer_role.id,
            email=normalized_email,
            full_name=payload.full_name.strip(),
            phone=payload.phone.strip() if payload.phone else None,
            password_hash=hash_password(payload.password),
            is_active=True,
            is_verified=True,
        )
        db.add(user)
        db.flush()

        db.add(
            Notification(
                user_id=user.id,
                channel="in_app",
                title="Welcome to Vivaah Couture",
                message="Your personal bridal atelier account is active. Enjoy complimentary bespoke measurement profiling.",
            )
        )
        db.commit()

        loaded = db.scalar(
            select(User).options(joinedload(User.role)).where(User.id == user.id)
        )
        assert loaded is not None

        access = create_access_token(str(loaded.id), loaded.role.name)
        refresh = create_refresh_token(str(loaded.id), loaded.role.name)
        set_auth_cookies(response, access, refresh)
        return AuthMessageResponse(
            message="Account created successfully",
            user=serialize_user(loaded),
        )

    @staticmethod
    def login(
        db: Session, payload: LoginRequest, response: Response
    ) -> tuple[User, AuthMessageResponse]:
        normalized_email = payload.email.strip().lower()
        user = db.scalar(
            select(User)
            .options(joinedload(User.role))
            .where(User.email == normalized_email)
        )
        if not user or not verify_password(payload.password, user.password_hash):
            raise UnauthorizedError("Invalid email or password")
        if not user.is_active:
            raise UnauthorizedError("Your account has been deactivated")

        access = create_access_token(str(user.id), user.role.name)
        refresh = create_refresh_token(str(user.id), user.role.name)
        set_auth_cookies(response, access, refresh)
        return user, AuthMessageResponse(
            message="Signed in successfully",
            user=serialize_user(user),
        )

    @staticmethod
    def refresh_session(
        db: Session, refresh_token: Optional[str], response: Response
    ) -> AuthMessageResponse:
        if not refresh_token:
            raise UnauthorizedError("Refresh token missing")
        try:
            payload = decode_token(refresh_token, refresh=True)
            if payload.get("type") != "refresh":
                raise UnauthorizedError("Invalid refresh token")
            user_id = int(payload["sub"])
        except Exception as exc:
            raise UnauthorizedError("Session expired. Please sign in again.") from exc

        user = db.scalar(
            select(User).options(joinedload(User.role)).where(User.id == user_id)
        )
        if not user or not user.is_active:
            raise UnauthorizedError("Account unavailable")

        access = create_access_token(str(user.id), user.role.name)
        new_refresh = create_refresh_token(str(user.id), user.role.name)
        set_auth_cookies(response, access, new_refresh)
        return AuthMessageResponse(
            message="Session refreshed",
            user=serialize_user(user),
        )

    @staticmethod
    def logout(response: Response) -> AuthMessageResponse:
        clear_auth_cookies(response)
        return AuthMessageResponse(message="Signed out successfully")

    @staticmethod
    def forgot_password(db: Session, email: str) -> AuthMessageResponse:
        normalized_email = email.strip().lower()
        user = db.scalar(select(User).where(User.email == normalized_email))
        reset_token: Optional[str] = None
        if user:
            reset_token = create_password_reset_token(user.email)
            db.add(
                Notification(
                    user_id=user.id,
                    channel="email",
                    title="Password Reset Requested",
                    message="Use the secure password reset link within 30 minutes to update your password.",
                )
            )
            db.commit()

        return AuthMessageResponse(
            message="If an account matches that email, password reset instructions have been generated.",
            reset_token=reset_token,
        )

    @staticmethod
    def reset_password(db: Session, payload: ResetPasswordRequest) -> AuthMessageResponse:
        try:
            decoded = decode_token(payload.token, refresh=False)
            if decoded.get("type") != "password_reset":
                raise UnauthorizedError("Invalid password reset token")
            email = str(decoded["sub"]).lower()
        except Exception as exc:
            raise UnauthorizedError("Reset token is invalid or expired") from exc

        user = db.scalar(select(User).where(User.email == email))
        if not user:
            raise NotFoundError("Account not found")

        user.password_hash = hash_password(payload.new_password)
        db.commit()
        return AuthMessageResponse(message="Password updated successfully. You may now sign in.")
