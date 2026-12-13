"use client";

import { Heart, Star } from "lucide-react";
import Link from "next/link";
import React from "react";
import { useCart } from "@/hooks/CartContext";
import type { ProductSummary } from "@/types";
import { formatINR, getDiscountPercent } from "@/utils/format";

export function ProductCard({ product }: { product: ProductSummary }) {
  const { wishlistIds, toggleWishlist } = useCart();
  const isWishlisted = wishlistIds.has(product.id);
  const discountPct = getDiscountPercent(product.price, product.discount_price);
  const primaryImg =
    product.primary_image ??
    product.images[0]?.image_url ??
    "/images/catalog/bridal-crimson-zardozi.jpg";
  const secondaryImg = product.images[1]?.image_url;

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-champagne bg-ivory-warm">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={primaryImg}
            alt={product.name}
            className={`h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105 ${
              secondaryImg ? "group-hover:opacity-0" : ""
            }`}
          />
          {secondaryImg && (
            <img
              src={secondaryImg}
              alt={`${product.name} alternate view`}
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-700 ease-out group-hover:scale-105 group-hover:opacity-100"
            />
          )}
        </Link>

        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {discountPct && (
            <span className="rounded-full bg-maroon px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ivory">
              {discountPct}% Off
            </span>
          )}
          {product.is_new_arrival && !discountPct && (
            <span className="rounded-full bg-ivory/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-maroon">
              New Arrival
            </span>
          )}
          {!product.in_stock && (
            <span className="rounded-full bg-ink/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ivory">
              Sold Out
            </span>
          )}
        </div>

        <button
          type="button"
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          onClick={() => void toggleWishlist(product.id)}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-ivory/90 text-maroon shadow-sm backdrop-blur-sm transition hover:scale-105 hover:bg-ivory"
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? "fill-maroon text-maroon" : ""}`} />
        </button>
      </div>

      <div className="mt-3.5 flex flex-1 flex-col justify-between space-y-1.5">
        <div>
          <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-gold-dark">
            <span>{product.designer_name}</span>
            {product.rating_count > 0 && (
              <span className="flex items-center gap-1 text-ink-muted">
                <Star className="h-3 w-3 fill-gold text-gold" />
                {Number(product.rating_avg).toFixed(1)}
              </span>
            )}
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="mt-1 block font-serif text-lg font-medium leading-snug text-ink transition group-hover:text-maroon"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold text-maroon">
              {formatINR(product.discount_price ?? product.price)}
            </span>
            {product.discount_price && (
              <span className="text-xs text-ink-muted line-through">
                {formatINR(product.price)}
              </span>
            )}
          </div>
          {product.colors.length > 0 && (
            <div className="flex items-center gap-1">
              {product.colors.slice(0, 3).map((color) => (
                <span
                  key={color.id}
                  title={color.name}
                  style={{ backgroundColor: color.hex_code }}
                  className="h-3 w-3 rounded-full border border-champagne"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
