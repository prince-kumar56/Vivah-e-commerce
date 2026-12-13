from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field

from app.schemas.catalog import ProductSummaryResponse
from app.schemas.user import CustomMeasurementCreate, CustomMeasurementResponse


class CartAddItemRequest(BaseModel):
    variant_id: int
    quantity: int = Field(default=1, ge=1, le=20)
    custom_measurement_id: Optional[int] = None
    custom_measurement: Optional[CustomMeasurementCreate] = None


class CartUpdateItemRequest(BaseModel):
    quantity: Optional[int] = Field(default=None, ge=1, le=20)
    variant_id: Optional[int] = None


class CartApplyCouponRequest(BaseModel):
    code: str = Field(min_length=2, max_length=40)


class CartVariantOption(BaseModel):
    variant_id: int
    size_name: str
    size_code: str
    color_name: str
    color_hex: str
    available_quantity: int


class CartItemResponse(BaseModel):
    id: int
    variant_id: int
    product_id: int
    product_name: str
    product_slug: str
    primary_image: Optional[str] = None
    size_name: str
    size_code: str
    color_name: str
    color_hex: str
    unit_price: Decimal
    quantity: int
    line_total: Decimal
    available_quantity: int
    available_variants: List[CartVariantOption] = []
    custom_measurement: Optional[CustomMeasurementResponse] = None


class CartResponse(BaseModel):
    id: int
    items: List[CartItemResponse]
    item_count: int
    coupon_code: Optional[str] = None
    subtotal: Decimal
    discount_amount: Decimal
    shipping_amount: Decimal
    total_amount: Decimal
    free_shipping_threshold: Decimal


class WishlistToggleRequest(BaseModel):
    product_id: int


class WishlistItemResponse(BaseModel):
    id: int
    product: ProductSummaryResponse
