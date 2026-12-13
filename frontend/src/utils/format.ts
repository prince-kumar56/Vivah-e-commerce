export function formatINR(value: string | number | null | undefined): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0);
}

export function getDiscountPercent(
  price: string | number,
  discountPrice?: string | number | null,
): number | null {
  const orig = Number(price);
  const disc = Number(discountPrice);
  if (!discountPrice || !Number.isFinite(orig) || !Number.isFinite(disc) || disc >= orig) {
    return null;
  }
  return Math.round(((orig - disc) / orig) * 100);
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
