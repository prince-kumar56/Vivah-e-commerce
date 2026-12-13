from datetime import datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    display_order: int
    is_active: bool


class CategoryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    slug: str = Field(min_length=2, max_length=140)
    description: Optional[str] = None
    image_url: Optional[str] = None
    display_order: int = 0


class SizeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    code: str
    sort_order: int


class ColorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    hex_code: str


class ProductImageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    image_url: str
    alt_text: str
    is_primary: bool
    sort_order: int


class ProductVariantResponse(BaseModel):
    id: int
    sku: str
    size: SizeResponse
    color: ColorResponse
    additional_price: Decimal
    available_quantity: int
    is_active: bool


class ReviewCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    title: str = Field(min_length=3, max_length=160)
    comment: str = Field(min_length=5, max_length=2000)


class ReviewResponse(BaseModel):
    id: int
    user_name: str
    rating: int
    title: str
    comment: str
    is_verified_purchase: bool
    created_at: datetime


class ProductSummaryResponse(BaseModel):
    id: int
    name: str
    slug: str
    sku: str
    designer_name: str
    occasion: str
    fabric: str
    embroidery_type: str
    short_description: str
    price: Decimal
    discount_price: Optional[Decimal] = None
    is_featured: bool
    is_bestseller: bool
    is_new_arrival: bool
    is_trending: bool
    is_customizable: bool
    rating_avg: Decimal
    rating_count: int
    in_stock: bool
    category: CategoryResponse
    primary_image: Optional[str] = None
    images: List[ProductImageResponse] = []
    colors: List[ColorResponse] = []
    sizes: List[SizeResponse] = []


class ProductDetailResponse(ProductSummaryResponse):
    description: str
    care_instructions: str
    delivery_estimate: str
    return_policy: str
    view_count: int
    variants: List[ProductVariantResponse] = []
    reviews: List[ReviewResponse] = []


class ProductListResponse(BaseModel):
    items: List[ProductSummaryResponse]
    total: int
    page: int
    limit: int
    total_pages: int


class FilterMetadataResponse(BaseModel):
    occasions: List[str]
    fabrics: List[str]
    embroidery_types: List[str]
    designers: List[str]
    colors: List[ColorResponse]
    sizes: List[SizeResponse]
    price_min: Decimal
    price_max: Decimal


class VariantCreateInput(BaseModel):
    size_id: int
    color_id: int
    sku: Optional[str] = None
    additional_price: Decimal = Decimal("0.00")
    quantity: int = Field(default=5, ge=0)
    low_stock_threshold: int = Field(default=3, ge=0)


class ProductCreate(BaseModel):
    category_id: int
    name: str = Field(min_length=3, max_length=220)
    slug: Optional[str] = Field(default=None, max_length=240)
    sku: str = Field(min_length=3, max_length=64)
    designer_name: str = Field(default="Vivaah Atelier", max_length=140)
    occasion: str = Field(min_length=2, max_length=100)
    fabric: str = Field(min_length=2, max_length=120)
    embroidery_type: str = Field(min_length=2, max_length=120)
    short_description: str = Field(min_length=5, max_length=350)
    description: str = Field(min_length=10)
    care_instructions: str = "Dry clean only. Store wrapped in breathable muslin cloth."
    delivery_estimate: str = "7-14 business days (handcrafted to order)"
    return_policy: str = "Eligible for exchange or store credit within 7 days for standard sizes."
    price: Decimal = Field(gt=0)
    discount_price: Optional[Decimal] = Field(default=None, gt=0)
    is_customizable: bool = True
    is_featured: bool = False
    is_bestseller: bool = False
    is_new_arrival: bool = True
    is_trending: bool = False
    image_urls: List[str] = Field(default_factory=list)
    variants: List[VariantCreateInput] = Field(default_factory=list)


class ProductUpdate(BaseModel):
    category_id: Optional[int] = None
    name: Optional[str] = Field(default=None, min_length=3, max_length=220)
    designer_name: Optional[str] = Field(default=None, max_length=140)
    occasion: Optional[str] = Field(default=None, max_length=100)
    fabric: Optional[str] = Field(default=None, max_length=120)
    embroidery_type: Optional[str] = Field(default=None, max_length=120)
    short_description: Optional[str] = Field(default=None, max_length=350)
    description: Optional[str] = None
    price: Optional[Decimal] = Field(default=None, gt=0)
    discount_price: Optional[Decimal] = None
    is_customizable: Optional[bool] = None
    is_featured: Optional[bool] = None
    is_bestseller: Optional[bool] = None
    is_new_arrival: Optional[bool] = None
    is_trending: Optional[bool] = None
    is_active: Optional[bool] = None
    image_urls: Optional[List[str]] = None
