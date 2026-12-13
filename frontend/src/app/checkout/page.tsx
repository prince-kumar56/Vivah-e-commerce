"use client";

import { Lock, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import React, { useEffect, useState } from "react";
import { useAuth } from "@/hooks/AuthContext";
import { useCart } from "@/hooks/CartContext";
import { useToast } from "@/hooks/ToastContext";
import { createAddress, listAddresses } from "@/services/auth";
import {
  createOrder,
  createRazorpayOrder,
  simulateTestPayment,
  verifyRazorpayPayment,
} from "@/services/cart";
import type { Address } from "@/types";
import { formatINR } from "@/utils/format";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [notes, setNotes] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);

  const [newAddr, setNewAddr] = useState({
    label: "Home",
    recipient_name: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postal_code: "",
    country: "India",
    address_type: "both" as const,
    is_default: true,
  });

  useEffect(() => {
    if (!user) return;
    void listAddresses()
      .then((list) => {
        setAddresses(list);
        const def = list.find((a) => a.is_default) ?? list[0];
        if (def) setSelectedAddressId(def.id);
      })
      .catch(() => {});
  }, [user]);

  if (authLoading || !cart) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-sm text-ink-muted">
        Preparing your Vivaah Couture checkout...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-serif text-4xl text-maroon">Sign In to Checkout</h1>
        <p className="mt-3 text-sm text-ink-muted">
          Please sign in or create an account so we can save your bridal
          measurements, delivery address, and order tracking.
        </p>
        <div className="mt-6 flex justify-center gap-4">
          <Link
            href="/login"
            className="rounded-full bg-maroon px-7 py-3 text-xs font-semibold uppercase tracking-widest text-ivory"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="rounded-full border border-maroon px-7 py-3 text-xs font-semibold uppercase tracking-widest text-maroon"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart || cart.items.length === 0) {
      showToast("Your bag is empty", "error");
      return;
    }

    setPlacingOrder(true);
    try {
      let shippingId = selectedAddressId;
      if (!shippingId) {
        const saved = await createAddress(newAddr);
        shippingId = saved.id;
      }

      const order = await createOrder({
        shipping_address_id: shippingId,
        same_as_shipping: sameAsShipping,
        coupon_code: cart.coupon_code ?? undefined,
        notes: notes || undefined,
      });

      const rzpOrder = await createRazorpayOrder(order.id);
      const isPlaceholder = rzpOrder.razorpay_key_id.includes("replace_with");

      if (!isPlaceholder && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: rzpOrder.razorpay_key_id,
          amount: rzpOrder.amount_paise,
          currency: rzpOrder.currency,
          name: "Vivaah Couture",
          description: `Order ${order.order_number}`,
          order_id: rzpOrder.razorpay_order_id,
          prefill: {
            name: user?.full_name,
            email: user?.email,
            contact: user?.phone ?? "",
          },
          theme: { color: "#5C1622" },
          handler: async (resp: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            await verifyRazorpayPayment({
              order_id: order.id,
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            await refreshCart();
            showToast("Payment verified & order confirmed!", "success");
            router.push(`/orders/${order.order_number}`);
          },
        });
        rzp.open();
      } else {
        // Test-mode verification path when demo placeholder keys are active
        await simulateTestPayment({
          order_id: order.id,
          razorpay_order_id: rzpOrder.razorpay_order_id,
        });
        await refreshCart();
        showToast("Test-mode payment verified & order confirmed!", "success");
        router.push(`/orders/${order.order_number}`);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Checkout failed. Please try again.",
        "error",
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="font-serif text-4xl font-semibold text-maroon">
          Checkout &amp; Payment
        </h1>

        <form onSubmit={handleCheckout} className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-7">
            <section className="rounded-2xl border border-champagne bg-ivory-warm p-6">
              <h2 className="font-serif text-2xl font-semibold text-maroon">
                1. Delivery Address
              </h2>

              {addresses.length > 0 && (
                <div className="mt-4 space-y-3">
                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${
                        selectedAddressId === addr.id
                          ? "border-maroon bg-ivory"
                          : "border-champagne bg-ivory/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name="shippingAddress"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="mt-1 text-maroon focus:ring-maroon"
                      />
                      <div className="text-sm">
                        <p className="font-semibold text-ink">
                          {addr.recipient_name} ({addr.label})
                        </p>
                        <p className="text-ink-muted">
                          {addr.line1}
                          {addr.line2 ? `, ${addr.line2}` : ""}, {addr.city},{" "}
                          {addr.state} — {addr.postal_code}
                        </p>
                        <p className="text-xs text-ink-muted">Phone: {addr.phone}</p>
                      </div>
                    </label>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSelectedAddressId(null)}
                    className="text-xs font-semibold text-maroon underline"
                  >
                    + Ship to a different address
                  </button>
                </div>
              )}

              {selectedAddressId === null && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Recipient Full Name"
                    value={newAddr.recipient_name}
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, recipient_name: e.target.value })
                    }
                    className="rounded-lg border border-champagne bg-ivory px-3.5 py-2.5 text-sm"
                  />
                  <input
                    required
                    placeholder="Phone Number"
                    value={newAddr.phone}
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, phone: e.target.value })
                    }
                    className="rounded-lg border border-champagne bg-ivory px-3.5 py-2.5 text-sm"
                  />
                  <input
                    required
                    placeholder="Street Address / Apartment"
                    value={newAddr.line1}
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, line1: e.target.value })
                    }
                    className="rounded-lg border border-champagne bg-ivory px-3.5 py-2.5 text-sm sm:col-span-2"
                  />
                  <input
                    required
                    placeholder="City"
                    value={newAddr.city}
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, city: e.target.value })
                    }
                    className="rounded-lg border border-champagne bg-ivory px-3.5 py-2.5 text-sm"
                  />
                  <input
                    required
                    placeholder="State"
                    value={newAddr.state}
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, state: e.target.value })
                    }
                    className="rounded-lg border border-champagne bg-ivory px-3.5 py-2.5 text-sm"
                  />
                  <input
                    required
                    placeholder="PIN Code"
                    value={newAddr.postal_code}
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, postal_code: e.target.value })
                    }
                    className="rounded-lg border border-champagne bg-ivory px-3.5 py-2.5 text-sm"
                  />
                  <input
                    placeholder="Landmark (Optional)"
                    onChange={(e) =>
                      setNewAddr({ ...newAddr, line2: e.target.value })
                    }
                    className="rounded-lg border border-champagne bg-ivory px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              <label className="mt-5 flex items-center gap-2 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={sameAsShipping}
                  onChange={(e) => setSameAsShipping(e.target.checked)}
                  className="rounded border-champagne text-maroon"
                />
                Billing address is the same as delivery address
              </label>
            </section>

            <section className="rounded-2xl border border-champagne bg-ivory-warm p-6">
              <h2 className="font-serif text-2xl font-semibold text-maroon">
                2. Atelier &amp; Delivery Notes
              </h2>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Wedding date, preferred delivery window, or gift note..."
                className="mt-3 w-full rounded-lg border border-champagne bg-ivory px-3.5 py-2.5 text-sm"
              />
            </section>
          </div>

          <aside className="rounded-2xl border border-champagne bg-ivory-warm p-6 lg:col-span-5 lg:self-start">
            <h2 className="font-serif text-2xl font-semibold text-maroon">
              Order Summary
            </h2>
            <ul className="mt-4 space-y-3 border-b border-champagne pb-4 text-sm">
              {cart?.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <div>
                    <p className="font-medium text-ink">{item.product_name}</p>
                    <p className="text-xs text-ink-muted">
                      {item.color_name} / {item.size_code} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-medium">{formatINR(item.line_total)}</span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd>{formatINR(cart?.subtotal)}</dd>
              </div>
              {Number(cart?.discount_amount ?? 0) > 0 && (
                <div className="flex justify-between text-maroon">
                  <dt>Discount ({cart?.coupon_code})</dt>
                  <dd>-{formatINR(cart?.discount_amount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-muted">Insured Shipping</dt>
                <dd>
                  {Number(cart?.shipping_amount ?? 0) === 0
                    ? "Complimentary"
                    : formatINR(cart?.shipping_amount)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-champagne pt-3 text-lg font-semibold text-maroon">
                <dt>Payable Amount</dt>
                <dd>{formatINR(cart?.total_amount)}</dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={placingOrder || !cart?.items.length}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-maroon py-4 text-xs font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-maroon-deep disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              {placingOrder ? "Processing Payment..." : "Pay Securely with Razorpay"}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-gold-dark" />
              256-bit Encrypted • Signature Verified on Backend • Zero Card Storage
            </p>
          </aside>
        </form>
      </div>
    </>
  );
}
