from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=25)


class AddressCreate(BaseModel):
    label: str = Field(default="Home", max_length=60)
    recipient_name: str = Field(min_length=2, max_length=150)
    phone: str = Field(min_length=7, max_length=25)
    line1: str = Field(min_length=3, max_length=255)
    line2: Optional[str] = Field(default=None, max_length=255)
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    postal_code: str = Field(min_length=4, max_length=20)
    country: str = Field(default="India", max_length=80)
    address_type: str = Field(default="both", pattern="^(shipping|billing|both)$")
    is_default: bool = False
    landmark: Optional[str] = Field(default=None, max_length=255)


class AddressUpdate(BaseModel):
    label: Optional[str] = Field(default=None, max_length=60)
    recipient_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, min_length=7, max_length=25)
    line1: Optional[str] = Field(default=None, min_length=3, max_length=255)
    line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, min_length=2, max_length=100)
    state: Optional[str] = Field(default=None, min_length=2, max_length=100)
    postal_code: Optional[str] = Field(default=None, min_length=4, max_length=20)
    country: Optional[str] = Field(default=None, max_length=80)
    address_type: Optional[str] = Field(default=None, pattern="^(shipping|billing|both)$")
    is_default: Optional[bool] = None
    landmark: Optional[str] = Field(default=None, max_length=255)


class AddressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    label: str
    recipient_name: str
    phone: str
    line1: str
    line2: Optional[str] = None
    city: str
    state: str
    postal_code: str
    country: str
    address_type: str
    is_default: bool
    landmark: Optional[str] = None


class CustomMeasurementCreate(BaseModel):
    profile_name: str = Field(default="Bridal Custom Fit", min_length=2, max_length=120)
    unit: str = Field(default="inches", pattern="^(inches|cm)$")
    bust: Optional[Decimal] = Field(default=None, gt=15, lt=200)
    waist: Optional[Decimal] = Field(default=None, gt=15, lt=200)
    hip: Optional[Decimal] = Field(default=None, gt=15, lt=200)
    shoulder: Optional[Decimal] = Field(default=None, gt=8, lt=80)
    lehenga_length: Optional[Decimal] = Field(default=None, gt=20, lt=160)
    sleeve_length: Optional[Decimal] = Field(default=None, ge=0, lt=80)
    blouse_notes: Optional[str] = Field(default=None, max_length=1000)


class CustomMeasurementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    profile_name: str
    unit: str
    bust: Optional[Decimal] = None
    waist: Optional[Decimal] = None
    hip: Optional[Decimal] = None
    shoulder: Optional[Decimal] = None
    lehenga_length: Optional[Decimal] = None
    sleeve_length: Optional[Decimal] = None
    blouse_notes: Optional[str] = None
    created_at: datetime


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    channel: str
    title: str
    message: str
    is_read: bool
    created_at: datetime


class NewsletterSubscribeRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)
