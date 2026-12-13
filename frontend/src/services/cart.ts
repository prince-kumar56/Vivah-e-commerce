import { apiFetch } from "@/services/api";
import type {
  Cart,
  CustomMeasurementInput,
  Order,
  ProductSummary,
  WishlistItem,
} from "@/types";

export function getCart(): Promise<Cart> {
  return apiFetch<Cart>("/cart");
}

export function addToCart(payload: {
  variant_id: number;
  quantity?: number;
  custom_measurement_id?: number | null;
  custom_measurement?: CustomMeasurementInput | null;
}): Promise<Cart> {
  return apiFetch<Cart>("/cart/items", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCartItem(
  itemId: number,
  payload: { quantity?: number; variant_id?: number },
): Promise<Cart> {
  return apiFetch<Cart>(`/cart/items/${itemId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function removeCartItem(itemId: number): Promise<Cart> {
  return apiFetch<Cart>(`/cart/items/${itemId}`, { method: "DELETE" });
}

export function applyCartCoupon(code: string): Promise<Cart> {
  return apiFetch<Cart>("/cart/coupon", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

export function removeCartCoupon(): Promise<Cart> {
  return apiFetch<Cart>("/cart/coupon", { method: "DELETE" });
}

export function listWishlist(): Promise<WishlistItem[]> {
  return apiFetch<WishlistItem[]>("/wishlist");
}

export function toggleWishlistItem(
  product_id: number,
): Promise<{ wishlisted: boolean }> {
  return apiFetch<{ wishlisted: boolean }>("/wishlist/toggle", {
    method: "POST",
    body: JSON.stringify({ product_id }),
  });
}

export function createOrder(payload: {
  shipping_address_id?: number;
  billing_address_id?: number;
  shipping_address?: Record<string, unknown>;
  billing_address?: Record<string, unknown>;
  same_as_shipping?: boolean;
  coupon_code?: string | null;
  notes?: string;
}): Promise<Order> {
  return apiFetch<Order>("/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listOrders(): Promise<Order[]> {
  return apiFetch<Order[]>("/orders");
}

export function getOrder(orderNumber: string): Promise<Order> {
  return apiFetch<Order>(`/orders/${encodeURIComponent(orderNumber)}`);
}

export function cancelOrder(orderNumber: string): Promise<Order> {
  return apiFetch<Order>(`/orders/${encodeURIComponent(orderNumber)}/cancel`, {
    method: "POST",
  });
}

export function requestOrderReturn(
  orderNumber: string,
  reason: string,
): Promise<Order> {
  return apiFetch<Order>(`/orders/${encodeURIComponent(orderNumber)}/return`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function createRazorpayOrder(order_id: number): Promise<{
  order_id: number;
  order_number: string;
  razorpay_order_id: string;
  razorpay_key_id: string;
  amount_paise: number;
  currency: string;
  is_test_mode: boolean;
}> {
  return apiFetch("/payments/razorpay/order", {
    method: "POST",
    body: JSON.stringify({ order_id }),
  });
}

export function verifyRazorpayPayment(payload: {
  order_id: number;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<Order> {
  return apiFetch<Order>("/payments/razorpay/verify", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function simulateTestPayment(payload: {
  order_id: number;
  razorpay_order_id: string;
}): Promise<Order> {
  return apiFetch<Order>("/payments/razorpay/simulate-test", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getTrendingRecommendations(limit = 8): Promise<ProductSummary[]> {
  return apiFetch<ProductSummary[]>(`/recommendations/trending?limit=${limit}`);
}

export function getPersonalizedRecommendations(limit = 8): Promise<ProductSummary[]> {
  return apiFetch<ProductSummary[]>(`/recommendations/personalized?limit=${limit}`);
}

export function getRecentlyViewed(limit = 8): Promise<ProductSummary[]> {
  return apiFetch<ProductSummary[]>(`/recommendations/recently-viewed?limit=${limit}`);
}

export function discoverByBudget(maxBudget: number, limit = 8): Promise<ProductSummary[]> {
  return apiFetch<ProductSummary[]>(
    `/recommendations/budget?max_budget=${maxBudget}&limit=${limit}`,
  );
}
