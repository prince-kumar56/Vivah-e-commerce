from typing import Optional

from fastapi import Cookie, Depends, Header
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import ACCESS_COOKIE_NAME, decode_token
from app.models import User


def _extract_token(
    cookie_token: Optional[str], authorization: Optional[str]
) -> Optional[str]:
    if cookie_token:
        return cookie_token
    if authorization and authorization.lower().startswith("bearer "):
        return authorization.split(" ", 1)[1].strip()
    return None


def get_optional_user(
    vc_access_token: Optional[str] = Cookie(default=None, alias=ACCESS_COOKIE_NAME),
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> Optional[User]:
    """Return authenticated user if valid token is present, otherwise None."""
    token = _extract_token(vc_access_token, authorization)
    if not token:
        return None
    try:
        payload = decode_token(token, refresh=False)
        if payload.get("type") != "access":
            return None
        user_id = int(payload["sub"])
    except Exception:
        return None

    user = db.scalar(
        select(User).options(joinedload(User.role)).where(User.id == user_id)
    )
    if not user or not user.is_active:
        return None
    return user


def get_current_user(
    user: Optional[User] = Depends(get_optional_user),
) -> User:
    """Require an authenticated active user."""
    if not user:
        raise UnauthorizedError("Authentication required")
    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Require an authenticated user with the admin role."""
    if not current_user.role or current_user.role.name != "admin":
        raise ForbiddenError("Administrator privileges required")
    return current_user
