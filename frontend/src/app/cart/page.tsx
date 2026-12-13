"use client";

import { Minus, Plus, Tag, Trash2 } from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";
import { useCart } from "@/hooks/CartContext";
import { formatINR } from "@/utils/format";

export default function CartPage() {
  const { cart, updateItem, removeItem, applyCoupon, removeCoupon } = useCart();
  const [couponCode, setCouponCode] = useState("");

  const items = cart?.items ?? [];

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    await applyCoupon(couponCode.trim());
    setCouponCode("");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-serif text-4xl font-semibold text-maroon">
        Shopping Bag
      </h1>

      {items.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-champagne bg-ivory-warm p-14 text-center">
          <p className="font-serif text-3xl text-ink">Your couture bag is empty</p>
          <p className="mt-2 text-sm text-ink-muted">
            Discover handcrafted bridal lehengas, sarees, and wedding jewellery.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-block rounded-full bg-maroon px-8 py-3 text-xs font-semibold uppercase tracking-widest text-ivory"
          >
            Browse Collections
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-5 rounded-2xl border border-champagne bg-ivory-warm p-5 sm:flex-row"
              >
                <Link
                  href={`/products/${item.product_slug}`}
                  className="h-36 w-28 shrink-0 overflow-hidden rounded-xl border border-champagne"
                >
                  <img
                    src={
                      item.primary_image ??
                      "/images/catalog/bridal-crimson-zardozi.jpg"
                    }
                    alt={item.product_name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        href={`/products/${item.product_slug}`}
                        className="font-serif text-2xl font-semibold text-maroon"
                      >
                        {item.product_name}
                      </Link>
                      <p className="mt-1 text-xs text-ink-muted">
                        Color: {item.color_name} • Size: {item.size_name}
                      </p>
                      {item.available_variants && item.available_variants.length > 1 && (
                        <div className="mt-2">
                          <label className="mr-2 text-[11px] uppercase tracking-wider text-gold-dark">
                            Switch Size / Color:
                          </label>
                          <select
                            value={item.variant_id}
                            onChange={(e) =>
                              void updateItem(item.id, {
                                variant_id: Number(e.target.value),
                              })
                            }
                            className="rounded-md border border-champagne bg-ivory px-2.5 py-1 text-xs text-ink"
                          >
                            {item.available_variants.map((v) => (
                              <option
                                key={v.variant_id}
                                value={v.variant_id}
                                disabled={v.available_quantity <= 0}
                              >
                                {v.color_name} / {v.size_code}
                                {v.available_quantity <= 0 ? " (Out of stock)" : ""}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      {item.custom_measurement && (
                        <p className="mt-1 text-xs font-medium text-maroon">
                          Custom Bridal Tailoring Attached
                          {item.custom_measurement.bust
                            ? ` (Bust ${item.custom_measurement.bust}")`
                            : ""}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeItem(item.id)}
                      aria-label="Remove item"
                      className="text-ink-muted hover:text-maroon"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center rounded-full border border-champagne bg-ivory">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          void updateItem(item.id, { quantity: item.quantity - 1 })
                        }
                        className="px-3 py-1.5 disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-3 text-sm font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.available_quantity}
                        onClick={() =>
                          void updateItem(item.id, { quantity: item.quantity + 1 })
                        }
                        className="px-3 py-1.5 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-ink-muted">
                        {formatINR(item.unit_price)} each
                      </p>
                      <p className="text-lg font-semibold text-maroon">
                        {formatINR(item.line_total)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="rounded-2xl border border-champagne bg-ivory-warm p-6 lg:col-span-4 lg:self-start">
            <h2 className="font-serif text-2xl font-semibold text-maroon">
              Order Summary
            </h2>

            <form onSubmit={handleCoupon} className="mt-5">
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink">
                <Tag className="h-3.5 w-3.5 text-gold-dark" />
                Privilege Coupon (Try VIVAAH10)
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Enter code"
                  className="flex-1 rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs uppercase"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-maroon px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ivory"
                >
                  Apply
                </button>
              </div>
              {cart?.coupon_code && (
                <div className="mt-2 flex items-center justify-between text-xs text-maroon">
                  <span>Applied: {cart.coupon_code}</span>
                  <button
                    type="button"
                    onClick={() => void removeCoupon()}
                    className="underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </form>

            <dl className="mt-6 space-y-3 border-t border-champagne pt-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd className="font-medium">{formatINR(cart?.subtotal)}</dd>
              </div>
              {Number(cart?.discount_amount ?? 0) > 0 && (
                <div className="flex justify-between text-maroon">
                  <dt>Coupon Savings</dt>
                  <dd>-{formatINR(cart?.discount_amount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-muted">Insured Bridal Shipping</dt>
                <dd className="font-medium">
                  {Number(cart?.shipping_amount ?? 0) === 0
                    ? "Complimentary"
                    : formatINR(cart?.shipping_amount)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-champagne pt-3 text-base font-semibold text-maroon">
                <dt>Total Payable</dt>
                <dd>{formatINR(cart?.total_amount)}</dd>
              </div>
            </dl>

            <Link
              href="/checkout"
              className="mt-6 block w-full rounded-full bg-maroon py-3.5 text-center text-xs font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-maroon-deep"
            >
              Proceed to Checkout
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
