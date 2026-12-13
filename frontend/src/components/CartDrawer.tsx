"use client";

import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import Link from "next/link";
import React from "react";
import { useCart } from "@/hooks/CartContext";
import { formatINR } from "@/utils/format";

export function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, updateItem, removeItem } = useCart();

  if (!drawerOpen) return null;

  const items = cart?.items ?? [];
  const subtotal = Number(cart?.subtotal ?? 0);
  const threshold = Number(cart?.free_shipping_threshold ?? 25000);
  const remainingForFreeShipping = Math.max(0, threshold - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-sm"
        onClick={() => setDrawerOpen(false)}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl">
        <div className="flex items-center justify-between border-b border-champagne px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-maroon" />
            <h2 className="font-serif text-2xl font-semibold text-maroon">
              Your Couture Bag
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close bag"
            onClick={() => setDrawerOpen(false)}
            className="rounded-full p-1.5 text-ink hover:bg-champagne-light"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-champagne bg-ivory-warm px-6 py-3 text-xs text-ink-muted">
          {remainingForFreeShipping === 0 && subtotal > 0 ? (
            <span className="font-medium text-maroon">
              You have unlocked complimentary insured bridal shipping.
            </span>
          ) : (
            <span>
              Add {formatINR(remainingForFreeShipping)} more for complimentary
              insured delivery.
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-gold-muted" />
              <p className="mt-4 font-serif text-2xl text-ink">
                Your bag is currently empty
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Explore handcrafted bridal lehengas and festive drapes.
              </p>
              <Link
                href="/shop"
                onClick={() => setDrawerOpen(false)}
                className="mt-6 rounded-full bg-maroon px-6 py-2.5 text-xs font-medium uppercase tracking-widest text-ivory hover:bg-maroon-deep"
              >
                Explore Couture
              </Link>
            </div>
          ) : (
            <ul className="space-y-5">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex gap-4 border-b border-champagne pb-5 last:border-b-0"
                >
                  <Link
                    href={`/products/${item.product_slug}`}
                    onClick={() => setDrawerOpen(false)}
                    className="h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-champagne bg-ivory-warm"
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
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.product_slug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="font-serif text-base font-medium text-ink hover:text-maroon"
                        >
                          {item.product_name}
                        </Link>
                        <button
                          type="button"
                          aria-label="Remove item"
                          onClick={() => void removeItem(item.id)}
                          className="text-ink-muted hover:text-maroon"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {item.color_name} • Size {item.size_code}
                      </p>
                      {item.custom_measurement && (
                        <span className="mt-1 inline-block rounded-full bg-champagne-light px-2 py-0.5 text-[10px] font-medium text-maroon">
                          Bespoke Measurements Attached
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-champagne bg-ivory-warm">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          disabled={item.quantity <= 1}
                          onClick={() =>
                            void updateItem(item.id, { quantity: item.quantity - 1 })
                          }
                          className="px-2.5 py-1 text-ink disabled:opacity-40"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2 text-xs font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={item.quantity >= item.available_quantity}
                          onClick={() =>
                            void updateItem(item.id, { quantity: item.quantity + 1 })
                          }
                          className="px-2.5 py-1 text-ink disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-maroon">
                        {formatINR(item.line_total)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-champagne bg-ivory-warm p-6">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-muted">Subtotal</span>
              <span className="font-semibold text-ink">{formatINR(cart?.subtotal)}</span>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Coupons and shipping calculated at bag &amp; checkout.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link
                href="/cart"
                onClick={() => setDrawerOpen(false)}
                className="rounded-full border border-maroon py-3 text-center text-xs font-semibold uppercase tracking-widest text-maroon transition hover:bg-champagne-light"
              >
                View Bag
              </Link>
              <Link
                href="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="rounded-full bg-maroon py-3 text-center text-xs font-semibold uppercase tracking-widest text-ivory transition hover:bg-maroon-deep"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
