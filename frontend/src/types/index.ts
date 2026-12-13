export interface User {
  id: number;
  email: string;
  full_name: string;
  phone?: string | null;
  role: "customer" | "admin" | string;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
}

export interface Address {
  id: number;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  address_type: "shipping" | "billing" | "both";
  is_default: boolean;
  landmark?: string | null;
}

export interface CustomMeasurementInput {
  profile_name: string;
  unit: "inches" | "cm";
  bust?: number | null;
  waist?: number | null;
  hip?: number | null;
  shoulder?: number | null;
  lehenga_length?: number | null;
  sleeve_length?: number | null;
  blouse_notes?: string | null;
}

export interface CustomMeasurement extends CustomMeasurementInput {
  id: number;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  display_order: number;
  is_active: boolean;
}

export interface Size {
  id: number;
  name: string;
  code: string;
  sort_order: number;
}

export interface Color {
  id: number;
  name: string;
  hex_code: string;
}

export interface ProductImage {
  id: number;
  image_url: string;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
}

export interface ProductVariant {
  id: number;
  sku: string;
  size: Size;
  color: Color;
  additional_price: string | number;
  available_quantity: number;
  is_active: boolean;
}

export interface Review {
  id: number;
  user_name: string;
  rating: number;
  title: string;
  comment: string;
  is_verified_purchase: boolean;
  created_at: string;
}

export interface ProductSummary {
  id: number;
  name: string;
  slug: string;
  sku: string;
  designer_name: string;
  occasion: string;
  fabric: string;
  embroidery_type: string;
  short_description: string;
  price: string | number;
  discount_price?: string | number | null;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new_arrival: boolean;
  is_trending: boolean;
  is_customizable: boolean;
  rating_avg: string | number;
  rating_count: number;
  in_stock: boolean;
  category: Category;
  primary_image?: string | null;
  images: ProductImage[];
  colors: Color[];
  sizes: Size[];
}

export interface ProductDetail extends ProductSummary {
  description: string;
  care_instructions: string;
  delivery_estimate: string;
  return_policy: string;
  view_count: number;
  variants: ProductVariant[];
  reviews: Review[];
}

export interface ProductListResponse {
  items: ProductSummary[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface FilterMetadata {
  occasions: string[];
  fabrics: string[];
  embroidery_types: string[];
  designers: string[];
  colors: Color[];
  sizes: Size[];
  price_min: string | number;
  price_max: string | number;
}

export interface CartVariantOption {
  variant_id: number;
  size_name: string;
  size_code: string;
  color_name: string;
  color_hex: string;
  available_quantity: number;
}

export interface CartItem {
  id: number;
  variant_id: number;
  product_id: number;
  product_name: string;
  product_slug: string;
  primary_image?: string | null;
  size_name: string;
  size_code: string;
  color_name: string;
  color_hex: string;
  unit_price: string | number;
  quantity: number;
  line_total: string | number;
  available_quantity: number;
  available_variants?: CartVariantOption[];
  custom_measurement?: CustomMeasurement | null;
}

export interface NotificationItem {
  id: number;
  channel: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface Cart {
  id: number;
  items: CartItem[];
  item_count: number;
  coupon_code?: string | null;
  subtotal: string | number;
  discount_amount: string | number;
  shipping_amount: string | number;
  total_amount: string | number;
  free_shipping_threshold: string | number;
}

export interface WishlistItem {
  id: number;
  product: ProductSummary;
}

export interface OrderItem {
  id: number;
  variant_id: number;
  product_name: string;
  variant_label: string;
  unit_price: string | number;
  quantity: number;
  line_total: string | number;
  custom_measurements_snapshot?: Record<string, unknown> | null;
}

export interface Payment {
  id: number;
  gateway: string;
  razorpay_order_id: string;
  razorpay_payment_id?: string | null;
  amount: string | number;
  currency: string;
  status: string;
  created_at: string;
}

export interface Order {
  id: number;
  order_number: string;
  status: string;
  payment_status: string;
  subtotal: string | number;
  discount_amount: string | number;
  shipping_amount: string | number;
  total_amount: string | number;
  shipping_address: Record<string, string | null>;
  billing_address: Record<string, string | null>;
  tracking_number?: string | null;
  carrier_name?: string | null;
  notes?: string | null;
  return_reason?: string | null;
  items: OrderItem[];
  payments: Payment[];
  created_at: string;
  updated_at: string;
}

export interface AdminAnalytics {
  total_revenue: string | number;
  total_orders: number;
  total_customers: number;
  total_products: number;
  pending_orders: number;
  completed_orders: number;
  low_stock_count: number;
  low_stock_products: Array<{
    variant_id: number;
    sku: string;
    product_name: string;
    size: string;
    color: string;
    available_quantity: number;
    low_stock_threshold: number;
  }>;
  monthly_sales: Array<{ month: string; revenue: string | number; orders: number }>;
  category_sales: Array<{
    category: string;
    revenue: string | number;
    units_sold: number;
  }>;
  bestselling_products: Array<{
    product_id: number;
    name: string;
    sku: string;
    units_sold: number;
    revenue: string | number;
  }>;
}

export interface AdminCustomer {
  id: number;
  email: string;
  full_name: string;
  phone?: string | null;
  role: string;
  is_active: boolean;
  orders_count: number;
  total_spent: string | number;
  created_at: string;
}
