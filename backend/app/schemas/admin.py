from datetime import datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, EmailStr, Field


class MonthlySalesPoint(BaseModel):
    month: str
    revenue: Decimal
    orders: int


class CategorySalesPoint(BaseModel):
    category: str
    revenue: Decimal
    units_sold: int


class BestsellerPoint(BaseModel):
    product_id: int
    name: str
    sku: str
    units_sold: int
    revenue: Decimal


class LowStockAlertItem(BaseModel):
    variant_id: int
    sku: str
    product_name: str
    size: str
    color: str
    available_quantity: int
    low_stock_threshold: int


class AdminAnalyticsResponse(BaseModel):
    total_revenue: Decimal
    total_orders: int
    total_customers: int
    total_products: int
    pending_orders: int
    completed_orders: int
    low_stock_count: int
    low_stock_products: List[LowStockAlertItem]
    monthly_sales: List[MonthlySalesPoint]
    category_sales: List[CategorySalesPoint]
    bestselling_products: List[BestsellerPoint]


class AdminCustomerResponse(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    phone: Optional[str] = None
    role: str
    is_active: bool
    orders_count: int
    total_spent: Decimal
    created_at: datetime


class AdminCustomerStatusUpdate(BaseModel):
    is_active: bool


class AdminOrderUpdateRequest(BaseModel):
    status: Optional[str] = Field(
        default=None,
        pattern="^(pending|confirmed|tailored|shipped|delivered|cancelled|return_requested|refunded)$",
    )
    payment_status: Optional[str] = Field(
        default=None, pattern="^(pending|paid|failed|refunded)$"
    )
    tracking_number: Optional[str] = Field(default=None, max_length=120)
    carrier_name: Optional[str] = Field(default=None, max_length=80)
    notes: Optional[str] = Field(default=None, max_length=1000)


class AdminInventoryUpdateRequest(BaseModel):
    quantity: int = Field(ge=0)
    low_stock_threshold: Optional[int] = Field(default=None, ge=0)
