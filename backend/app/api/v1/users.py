from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.middleware.auth import get_current_user
from app.models import Address, CustomMeasurement, Notification, User
from app.schemas.auth import UserResponse
from app.schemas.user import (
    AddressCreate,
    AddressResponse,
    AddressUpdate,
    CustomMeasurementCreate,
    CustomMeasurementResponse,
    NewsletterSubscribeRequest,
    NotificationResponse,
    UserProfileUpdate,
)
from app.services.auth_service import serialize_user

router = APIRouter(prefix="/users", tags=["Users & Account"])


@router.put("/profile", response_model=UserResponse, summary="Update customer profile")
def update_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip() or None
    db.commit()
    db.refresh(current_user)
    return serialize_user(current_user)


@router.get("/addresses", response_model=list[AddressResponse], summary="List saved addresses")
def list_addresses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AddressResponse]:
    addresses = list(
        db.scalars(
            select(Address)
            .where(Address.user_id == current_user.id)
            .order_by(Address.is_default.desc(), Address.created_at.desc())
        ).all()
    )
    return [AddressResponse.model_validate(a) for a in addresses]


@router.post(
    "/addresses",
    response_model=AddressResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Save a new shipping or billing address",
)
def create_address(
    payload: AddressCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AddressResponse:
    if payload.is_default:
        existing_defaults = db.scalars(
            select(Address).where(
                Address.user_id == current_user.id, Address.is_default.is_(True)
            )
        ).all()
        for addr in existing_defaults:
            addr.is_default = False

    addr = Address(user_id=current_user.id, **payload.model_dump())
    db.add(addr)
    db.commit()
    db.refresh(addr)
    return AddressResponse.model_validate(addr)


@router.put("/addresses/{address_id}", response_model=AddressResponse, summary="Update address")
def update_address(
    address_id: int,
    payload: AddressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AddressResponse:
    addr = db.scalar(
        select(Address).where(
            Address.id == address_id, Address.user_id == current_user.id
        )
    )
    if not addr:
        raise NotFoundError("Address not found")

    data = payload.model_dump(exclude_unset=True)
    if data.get("is_default"):
        for other in db.scalars(
            select(Address).where(
                Address.user_id == current_user.id, Address.id != address_id
            )
        ).all():
            other.is_default = False

    for k, v in data.items():
        setattr(addr, k, v)
    db.commit()
    db.refresh(addr)
    return AddressResponse.model_validate(addr)


@router.delete(
    "/addresses/{address_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete saved address",
)
def delete_address(
    address_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    addr = db.scalar(
        select(Address).where(
            Address.id == address_id, Address.user_id == current_user.id
        )
    )
    if not addr:
        raise NotFoundError("Address not found")
    db.delete(addr)
    db.commit()


@router.get(
    "/measurements",
    response_model=list[CustomMeasurementResponse],
    summary="List saved bridal measurement profiles",
)
def list_measurements(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CustomMeasurementResponse]:
    items = list(
        db.scalars(
            select(CustomMeasurement)
            .where(CustomMeasurement.user_id == current_user.id)
            .order_by(CustomMeasurement.created_at.desc())
        ).all()
    )
    return [CustomMeasurementResponse.model_validate(m) for m in items]


@router.post(
    "/measurements",
    response_model=CustomMeasurementResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Save custom bridal measurements",
)
def create_measurement(
    payload: CustomMeasurementCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CustomMeasurementResponse:
    cm = CustomMeasurement(user_id=current_user.id, **payload.model_dump())
    db.add(cm)
    db.commit()
    db.refresh(cm)
    return CustomMeasurementResponse.model_validate(cm)


@router.get(
    "/notifications",
    response_model=list[NotificationResponse],
    summary="List customer notifications",
)
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[NotificationResponse]:
    notes = list(
        db.scalars(
            select(Notification)
            .where(Notification.user_id == current_user.id)
            .order_by(Notification.created_at.desc())
            .limit(30)
        ).all()
    )
    return [NotificationResponse.model_validate(n) for n in notes]


@router.post(
    "/newsletter",
    status_code=status.HTTP_201_CREATED,
    summary="Subscribe to Vivaah Couture newsletter",
)
def subscribe_newsletter(
    payload: NewsletterSubscribeRequest,
    db: Session = Depends(get_db),
) -> dict[str, str]:
    email = payload.email.strip().lower()
    db.add(
        Notification(
            user_id=None,
            channel="newsletter",
            title="Newsletter Subscription",
            message=f"Subscribed {email} to Vivaah Couture bridal previews & private trunk shows.",
            is_read=False,
        )
    )
    db.commit()
    return {"message": "Welcome to Vivaah Couture. You are subscribed to private atelier previews."}
