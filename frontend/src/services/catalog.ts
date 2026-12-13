import { apiFetch } from "@/services/api";
import type {
  Category,
  FilterMetadata,
  ProductDetail,
  ProductListResponse,
  ProductSummary,
  Review,
} from "@/types";

export interface ProductQueryParams {
  category?: string;
  search?: string;
  occasion?: string;
  color?: string;
  fabric?: string;
  size?: string;
  embroidery_type?: string;
  designer?: string;
  availability?: string;
  rating_min?: number;
  price_min?: number;
  price_max?: number;
  featured?: boolean;
  bestseller?: boolean;
  new_arrival?: boolean;
  trending?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}

export function listCategories(): Promise<Category[]> {
  return apiFetch<Category[]>("/categories");
}

export function getCategoryBySlug(slug: string): Promise<Category> {
  return apiFetch<Category>(`/categories/${encodeURIComponent(slug)}`);
}

export function listProducts(params: ProductQueryParams = {}): Promise<ProductListResponse> {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== "") {
      query.set(key, String(val));
    }
  });
  const qs = query.toString();
  return apiFetch<ProductListResponse>(`/products${qs ? `?${qs}` : ""}`);
}

export function getFilterMetadata(): Promise<FilterMetadata> {
  return apiFetch<FilterMetadata>("/products/filters");
}

export function getProductDetail(slug: string): Promise<ProductDetail> {
  return apiFetch<ProductDetail>(`/products/${encodeURIComponent(slug)}`);
}

export function createProductReview(
  slug: string,
  payload: { rating: number; title: string; comment: string },
): Promise<Review> {
  return apiFetch<Review>(`/products/${encodeURIComponent(slug)}/reviews`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getProductRecommendations(
  slug: string,
): Promise<{ related: ProductSummary[]; frequently_bought_together: ProductSummary[] }> {
  return apiFetch(`/products/${encodeURIComponent(slug)}/recommendations`);
}
