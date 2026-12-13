import { apiFetch } from "@/services/api";
import type {
  AdminAnalytics,
  AdminCustomer,
  Category,
  Color,
  Order,
  ProductDetail,
  ProductListResponse,
  Size,
} from "@/types";

export function getAdminAnalytics(): Promise<AdminAnalytics> {
  return apiFetch<AdminAnalytics>("/admin/analytics");
}

export function getAdminAttributes(): Promise<{
  sizes: Size[];
  colors: Color[];
  categories: Category[];
}> {
  return apiFetch("/admin/attributes");
}

export function getAdminProducts(page = 1, limit = 50): Promise<ProductListResponse> {
  return apiFetch<ProductListResponse>(`/admin/products?page=${page}&limit=${limit}`);
}

export function createAdminProduct(payload: Record<string, unknown>): Promise<ProductDetail> {
  return apiFetch<ProductDetail>("/admin/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAdminProduct(
  productId: number,
  payload: Record<string, unknown>,
): Promise<ProductDetail> {
  return apiFetch<ProductDetail>(`/admin/products/${productId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteAdminProduct(productId: number): Promise<void> {
  return apiFetch<void>(`/admin/products/${productId}`, { method: "DELETE" });
}

export function createAdminCategory(payload: {
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
}): Promise<Category> {
  return apiFetch<Category>("/admin/categories", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getAdminCustomerOrders(userId: number): Promise<Order[]> {
  return apiFetch<Order[]>(`/admin/customers/${userId}/orders`);
}

export async function uploadAdminProductImage(file: File): Promise<{ image_url: string }> {
  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE_URL}/admin/products/upload-image`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });
  if (!res.ok) {
    throw new Error("Image upload failed");
  }
  return (await res.json()) as { image_url: string };
}

export function getAdminOrders(): Promise<Order[]> {
  return apiFetch<Order[]>("/admin/orders");
}

export function updateAdminOrder(
  orderId: number,
  payload: {
    status?: string;
    payment_status?: string;
    tracking_number?: string;
    carrier_name?: string;
    notes?: string;
  },
): Promise<Order> {
  return apiFetch<Order>(`/admin/orders/${orderId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getAdminCustomers(): Promise<AdminCustomer[]> {
  return apiFetch<AdminCustomer[]>("/admin/customers");
}

export function updateAdminCustomerStatus(
  userId: number,
  is_active: boolean,
): Promise<AdminCustomer> {
  return apiFetch<AdminCustomer>(`/admin/customers/${userId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ is_active }),
  });
}

export function updateAdminInventory(
  variantId: number,
  quantity: number,
): Promise<unknown> {
  return apiFetch(`/admin/inventory/${variantId}`, {
    method: "PUT",
    body: JSON.stringify({ quantity }),
  });
}
