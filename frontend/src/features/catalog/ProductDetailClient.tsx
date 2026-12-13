"use client";

import {
  Check,
  Heart,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  ZoomIn,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { useAuth } from "@/hooks/AuthContext";
import { useCart } from "@/hooks/CartContext";
import { useToast } from "@/hooks/ToastContext";
import {
  createProductReview,
  getProductDetail,
  getProductRecommendations,
} from "@/services/catalog";
import type {
  CustomMeasurementInput,
  ProductDetail,
  ProductSummary,
} from "@/types";
import { formatDate, formatINR, getDiscountPercent } from "@/utils/format";

export function ProductDetailClient({ slug }: { slug: string }) {
  const { user } = useAuth();
  const { addItem, wishlistIds, toggleWishlist } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [related, setRelated] = useState<ProductSummary[]>([]);
  const [fbt, setFbt] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  const [selectedColorId, setSelectedColorId] = useState<number | null>(null);
  const [selectedSizeId, setSelectedSizeId] = useState<number | null>(null);

  const [useCustomMeasurements, setUseCustomMeasurements] = useState(false);
  const [measurements, setMeasurements] = useState<CustomMeasurementInput>({
    profile_name: "Bridal Custom Fit",
    unit: "inches",
    bust: undefined,
    waist: undefined,
    hip: undefined,
    shoulder: undefined,
    lehenga_length: undefined,
    sleeve_length: undefined,
    blouse_notes: "",
  });

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const [detail, recs] = await Promise.all([
          getProductDetail(slug),
          getProductRecommendations(slug),
        ]);
        setProduct(detail);
        setRelated(recs.related);
        setFbt(recs.frequently_bought_together);
        const firstVariant =
          detail.variants.find((v) => v.available_quantity > 0) ??
          detail.variants[0];
        if (firstVariant) {
          setSelectedColorId(firstVariant.color.id);
          setSelectedSizeId(firstVariant.size.id);
        }
      } catch {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="aspect-[3/4] animate-pulse rounded-2xl bg-champagne-light" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse rounded bg-champagne-light" />
            <div className="h-6 w-1/3 animate-pulse rounded bg-champagne-light" />
            <div className="h-40 animate-pulse rounded bg-champagne-light" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-maroon">Piece Not Found</h1>
        <p className="mt-2 text-sm text-ink-muted">
          This couture creation may have been archived or moved.
        </p>
      </div>
    );
  }

  const images =
    product.images.length > 0
      ? product.images
      : [
          {
            id: 0,
            image_url: "/images/catalog/bridal-crimson-zardozi.jpg",
            alt_text: product.name,
            is_primary: true,
            sort_order: 0,
          },
        ];
  const activeImg = images[activeImageIndex] ?? images[0];

  const matchingVariant =
    product.variants.find(
      (v) => v.color.id === selectedColorId && v.size.id === selectedSizeId,
    ) ??
    product.variants.find((v) => v.color.id === selectedColorId) ??
    product.variants[0];

  const effectivePrice =
    Number(product.discount_price ?? product.price) +
    Number(matchingVariant?.additional_price ?? 0);
  const discountPct = getDiscountPercent(product.price, product.discount_price);
  const isWishlisted = wishlistIds.has(product.id);

  const handleAddToBag = async () => {
    if (!matchingVariant) {
      showToast("Please select a size and color variant", "error");
      return;
    }
    await addItem({
      variant_id: matchingVariant.id,
      quantity: 1,
      custom_measurement: useCustomMeasurements ? measurements : null,
    });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast("Please sign in to submit a review", "info");
      return;
    }
    setSubmittingReview(true);
    try {
      const created = await createProductReview(product.slug, {
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });
      setProduct({
        ...product,
        reviews: [created, ...product.reviews],
        rating_count: product.rating_count + 1,
      });
      setReviewTitle("");
      setReviewComment("");
      showToast("Thank you for sharing your couture review", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not submit review",
        "error",
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-12">
        {/* Image Gallery with Interactive Zoom */}
        <div className="lg:col-span-6">
          <div
            className="relative aspect-[3/4] cursor-zoom-in overflow-hidden rounded-2xl border border-champagne bg-ivory-warm"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              setZoomOrigin({ x, y });
            }}
            onClick={() => setZoomed((z) => !z)}
          >
            <img
              src={activeImg.image_url}
              alt={activeImg.alt_text}
              style={{
                transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
              }}
              className={`h-full w-full object-cover transition-transform duration-300 ${
                zoomed ? "scale-[1.75]" : "hover:scale-110"
              }`}
            />
            <span className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-ivory/90 px-3 py-1.5 text-[11px] font-medium text-maroon shadow-sm">
              <ZoomIn className="h-3.5 w-3.5" />
              {zoomed ? "Click to Reset Zoom" : "Click to Zoom"}
            </span>
          </div>

          {images.length > 1 && (
            <div className="mt-4 flex gap-3 overflow-x-auto">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    setActiveImageIndex(idx);
                    setZoomed(false);
                  }}
                  className={`h-24 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                    idx === activeImageIndex ? "border-maroon" : "border-champagne"
                  }`}
                >
                  <img
                    src={img.image_url}
                    alt={img.alt_text}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info & Custom Bridal Tailoring */}
        <div className="lg:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-dark">
            {product.designer_name} • {product.category.name}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-maroon">
            {product.name}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <span className="text-2xl font-semibold text-ink">
              {formatINR(effectivePrice)}
            </span>
            {product.discount_price && (
              <>
                <span className="text-base text-ink-muted line-through">
                  {formatINR(product.price)}
                </span>
                {discountPct && (
                  <span className="rounded-full bg-maroon px-3 py-1 text-xs font-semibold text-ivory">
                    Save {discountPct}%
                  </span>
                )}
              </>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2 text-xs text-ink-muted">
            <Star className="h-4 w-4 fill-gold text-gold" />
            <span className="font-semibold text-ink">
              {Number(product.rating_avg).toFixed(1)}
            </span>
            <span>({product.rating_count} verified reviews)</span>
            <span>• SKU: {matchingVariant?.sku ?? product.sku}</span>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-ink-muted">
            {product.description}
          </p>

          {/* Color Selector */}
          {product.colors.length > 0 && (
            <div className="mt-7">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
                Color:{" "}
                <span className="text-maroon">
                  {product.colors.find((c) => c.id === selectedColorId)?.name}
                </span>
              </p>
              <div className="mt-2.5 flex flex-wrap gap-3">
                {product.colors.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => setSelectedColorId(color.id)}
                    className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs ${
                      selectedColorId === color.id
                        ? "border-maroon bg-champagne-light font-semibold text-maroon"
                        : "border-champagne bg-ivory text-ink"
                    }`}
                  >
                    <span
                      style={{ backgroundColor: color.hex_code }}
                      className="h-3.5 w-3.5 rounded-full border border-champagne"
                    />
                    {color.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Selector */}
          {product.sizes.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">
                  Size
                </p>
                {matchingVariant && (
                  <span className="text-xs text-ink-muted">
                    {matchingVariant.available_quantity > 0
                      ? `${matchingVariant.available_quantity} available`
                      : "Out of stock"}
                  </span>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {product.sizes.map((sz) => {
                  const variantForSz = product.variants.find(
                    (v) => v.size.id === sz.id && v.color.id === selectedColorId,
                  );
                  const disabled =
                    variantForSz && variantForSz.available_quantity <= 0;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      disabled={Boolean(disabled)}
                      onClick={() => {
                        setSelectedSizeId(sz.id);
                        setUseCustomMeasurements(false);
                      }}
                      className={`min-w-[52px] rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                        selectedSizeId === sz.id && !useCustomMeasurements
                          ? "border-maroon bg-maroon text-ivory"
                          : "border-champagne bg-ivory text-ink hover:border-maroon"
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      {sz.code}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom Bridal Measurements */}
          {product.is_customizable && (
            <div className="mt-7 rounded-2xl border border-champagne bg-ivory-warm p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-maroon" />
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-maroon">
                    Bespoke Bridal Measurements
                  </span>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={useCustomMeasurements}
                    onChange={(e) => setUseCustomMeasurements(e.target.checked)}
                    className="rounded border-champagne text-maroon focus:ring-maroon"
                  />
                  Customize Fit
                </label>
              </div>

              {useCustomMeasurements && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[
                    { key: "bust", label: "Bust (in)" },
                    { key: "waist", label: "Waist (in)" },
                    { key: "hip", label: "Hip (in)" },
                    { key: "shoulder", label: "Shoulder (in)" },
                    { key: "lehenga_length", label: "Lehenga Length (in)" },
                    { key: "sleeve_length", label: "Sleeve Length (in)" },
                  ].map((field) => (
                    <div key={field.key}>
                      <label className="block text-[11px] text-ink-muted">
                        {field.label}
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={
                          (measurements[
                            field.key as keyof CustomMeasurementInput
                          ] as number | undefined) ?? ""
                        }
                        onChange={(e) =>
                          setMeasurements((prev) => ({
                            ...prev,
                            [field.key]: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-champagne bg-ivory px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                  <div className="col-span-2 sm:col-span-3">
                    <label className="block text-[11px] text-ink-muted">
                      Blouse Customization Notes (neckline, tassels, padding)
                    </label>
                    <textarea
                      rows={2}
                      value={measurements.blouse_notes ?? ""}
                      onChange={(e) =>
                        setMeasurements((prev) => ({
                          ...prev,
                          blouse_notes: e.target.value,
                        }))
                      }
                      placeholder="e.g., Sweetheart neckline with padded cups and antique gold latkans"
                      className="mt-1 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-7 flex gap-3">
            <button
              type="button"
              disabled={!matchingVariant || matchingVariant.available_quantity <= 0}
              onClick={() => void handleAddToBag()}
              className="flex-1 rounded-full bg-maroon py-4 text-xs font-semibold uppercase tracking-[0.22em] text-ivory transition hover:bg-maroon-deep disabled:cursor-not-allowed disabled:opacity-50"
            >
              {matchingVariant && matchingVariant.available_quantity > 0
                ? "Add to Couture Bag"
                : "Currently Sold Out"}
            </button>
            <button
              type="button"
              onClick={() => void toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-maroon text-maroon transition hover:bg-champagne-light"
            >
              <Heart
                className={`h-5 w-5 ${isWishlisted ? "fill-maroon text-maroon" : ""}`}
              />
            </button>
          </div>

          {/* Craftsmanship & Policy Details */}
          <div className="mt-8 space-y-3 rounded-2xl border border-champagne bg-ivory-warm p-6 text-xs text-ink-muted">
            <div className="grid grid-cols-2 gap-3 border-b border-champagne pb-3">
              <div>
                <span className="block uppercase tracking-wider text-gold-dark">
                  Fabric
                </span>
                <span className="font-medium text-ink">{product.fabric}</span>
              </div>
              <div>
                <span className="block uppercase tracking-wider text-gold-dark">
                  Embroidery
                </span>
                <span className="font-medium text-ink">
                  {product.embroidery_type}
                </span>
              </div>
            </div>
            <p className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-maroon" />
              <span>
                <strong className="text-ink">Care:</strong>{" "}
                {product.care_instructions}
              </span>
            </p>
            <p className="flex items-start gap-2">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-maroon" />
              <span>
                <strong className="text-ink">Delivery Estimate:</strong>{" "}
                {product.delivery_estimate}
              </span>
            </p>
            <p className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-maroon" />
              <span>
                <strong className="text-ink">Return Policy:</strong>{" "}
                {product.return_policy}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Frequently Bought Together */}
      {fbt.length > 0 && (
        <section className="mt-16 border-t border-champagne pt-14">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
            Complete The Trousseau
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-maroon">
            Frequently Bought Together
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {fbt.map((item) => (
              <ProductCard key={`fbt-${item.id}`} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-champagne pt-14">
          <h2 className="font-serif text-3xl font-semibold text-maroon">
            You May Also Love
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={`rel-${item.id}`} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews */}
      <section className="mt-16 border-t border-champagne pt-14">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-serif text-3xl font-semibold text-maroon">
              Client Reviews ({product.reviews.length})
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Share your experience with the fabric, drape, and artisan tailoring.
            </p>

            <form
              onSubmit={handleReviewSubmit}
              className="mt-6 space-y-4 rounded-2xl border border-champagne bg-ivory-warm p-6"
            >
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-maroon">
                  Rating
                </label>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Stars
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-maroon">
                  Headline
                </label>
                <input
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Sum up your couture experience"
                  className="mt-1.5 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-maroon">
                  Review
                </label>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Describe the fit, craftsmanship, and occasion..."
                  className="mt-1.5 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full rounded-full bg-maroon py-3 text-xs font-semibold uppercase tracking-widest text-ivory hover:bg-maroon-deep disabled:opacity-50"
              >
                {submittingReview ? "Submitting..." : "Post Review"}
              </button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {product.reviews.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Be the first bride to review this creation.
              </p>
            ) : (
              product.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-champagne bg-ivory-warm p-6"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{rev.user_name}</span>
                      {rev.is_verified_purchase && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-champagne-light px-2.5 py-0.5 text-[10px] font-semibold text-maroon">
                          <Check className="h-3 w-3" /> Verified Buyer
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-ink-muted">
                      {formatDate(rev.created_at)}
                    </span>
                  </div>
                  <div className="mt-2 flex gap-1 text-gold">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-gold" />
                    ))}
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-semibold text-maroon">
                    {rev.title}
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
