from datetime import datetime
from decimal import Decimal
from typing import Any, List, Optional

from pydantic import BaseModel, Field

from app.schemas.user import AddressCreate


class CouponValidateRequest(BaseModel):
    code: str = Field(min_length=2, max_length=40)
    subtotal: Decimal = Field(ge=0)


class CouponValidateResponse(BaseModel):
    valid: bool
    code: str
    description: str
    discount_amount: Decimal
    message: str


class CheckoutCreateOrderRequest(BaseModel):
    shipping_address_id: Optional[int] = None
    billing_address_id: Optional[int] = None
    shipping_address: Optional[AddressCreate] = None
    billing_address: Optional[AddressCreate] = None
    same_as_shipping: bool = True
    coupon_code: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class OrderItemResponse(BaseModel):
    id: int
    variant_id: int
    product_name: str
    variant_label: str
    unit_price: Decimal
    quantity: int
    line_total: Decimal
    custom_measurements_snapshot: Optional[dict[str, Any]] = None


class PaymentResponse(BaseModel):
    id: int
    gateway: str
    razorpay_order_id: str
    razorpay_payment_id: Optional[str] = None
    amount: Decimal
    currency: str
    status: str
    created_at: datetime


class OrderResponse(BaseModel):
    id: int
    order_number: str
    status: str
    payment_status: str
    subtotal: Decimal
    discount_amount: Decimal
    shipping_amount: Decimal
    total_amount: Decimal
    shipping_address: dict[str, Any]
    billing_address: dict[str, Any]
    tracking_number: Optional[str] = None
    carrier_name: Optional[str] = None
    notes: Optional[str] = None
    return_reason: Optional[str] = None
    items: List[OrderItemResponse]
    payments: List[PaymentResponse] = []
    created_at: datetime
    updated_at: datetime


class RazorpayCreateOrderRequest(BaseModel):
    order_id: int


class RazorpayCreateOrderResponse(BaseModel):
    order_id: int
    order_number: str
    razorpay_order_id: str
    razorpay_key_id: str
    amount_paise: int
    currency: str
    is_test_mode: bool


class RazorpayVerifyRequest(BaseModel):
    order_id: int
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class ReturnRequestBody(BaseModel):
    reason: str = Field(min_length=5, max_length=1000)
