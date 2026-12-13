import { apiFetch } from "@/services/api";
import type {
  Address,
  CustomMeasurement,
  CustomMeasurementInput,
  NotificationItem,
  User,
} from "@/types";

export interface AuthResponse {
  message: string;
  user?: User | null;
  reset_token?: string | null;
}

export function getMe(): Promise<User> {
  return apiFetch<User>("/auth/me");
}

export function registerAccount(payload: {
  full_name: string;
  email: string;
  phone?: string;
  password: string;
}): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginAccount(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function logoutAccount(): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/logout", { method: "POST" });
}

export function forgotPassword(email: string): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(payload: {
  token: string;
  new_password: string;
}): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateProfile(payload: {
  full_name?: string;
  phone?: string;
}): Promise<User> {
  return apiFetch<User>("/users/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function listAddresses(): Promise<Address[]> {
  return apiFetch<Address[]>("/users/addresses");
}

export function createAddress(payload: Omit<Address, "id">): Promise<Address> {
  return apiFetch<Address>("/users/addresses", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAddress(
  id: number,
  payload: Partial<Omit<Address, "id">>,
): Promise<Address> {
  return apiFetch<Address>(`/users/addresses/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function listNotifications(): Promise<NotificationItem[]> {
  return apiFetch<NotificationItem[]>("/users/notifications");
}

export function deleteAddress(id: number): Promise<void> {
  return apiFetch<void>(`/users/addresses/${id}`, { method: "DELETE" });
}

export function listMeasurements(): Promise<CustomMeasurement[]> {
  return apiFetch<CustomMeasurement[]>("/users/measurements");
}

export function createMeasurement(
  payload: CustomMeasurementInput,
): Promise<CustomMeasurement> {
  return apiFetch<CustomMeasurement>("/users/measurements", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function subscribeNewsletter(email: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/users/newsletter", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}
