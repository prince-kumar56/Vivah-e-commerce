"use client";

import { CheckCircle2, Package, Truck } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import React, { useCallback, useEffect, useState } from "react";
import { useToast } from "@/hooks/ToastContext";
import { cancelOrder, getOrder, requestOrderReturn } from "@/services/cart";
import type { Order } from "@/types";
import { formatDate, formatINR } from "@/utils/format";

const TRACKING_STEPS = ["pending", "confirmed", "tailored", "shipped", "delivered"];

export default function OrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const { showToast } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [returnReason, setReturnReason] = useState("");
  const [loading, setLoading] = useState(true);

  const loadOrder = useCallback(async () => {
    if (!orderNumber) return;
    setLoading(true);
    try {
      const data = await getOrder(orderNumber);
      setOrder(data);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  if (loading) {
    return <div className="p-16 text-center text-sm">Loading order details...</div>;
  }

  if (!order) {
    return (
      <div className="p-16 text-center">
        <h1 className="font-serif text-3xl text-maroon">Order Not Found</h1>
        <Link href="/account" className="mt-4 inline-block text-sm underline">
          Return to Account
        </Link>
      </div>
    );
  }

  const currentIdx = TRACKING_STEPS.indexOf(order.status);

  const handleCancel = async () => {
    try {
      const updated = await cancelOrder(order.order_number);
      setOrder(updated);
      showToast("Order cancelled and stock restored", "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cannot cancel order", "error");
    }
  };

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await requestOrderReturn(order.order_number, returnReason);
      setOrder(updated);
      setReturnReason("");
      showToast("Return request submitted", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Return request failed", "error");
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-champagne bg-ivory-warm p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-champagne pb-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              <CheckCircle2 className="h-4 w-4 text-maroon" />
              Vivaah Couture Order
            </p>
            <h1 className="mt-1 font-serif text-3xl font-semibold text-maroon">
              {order.order_number}
            </h1>
            <p className="text-xs text-ink-muted">
              Placed on {formatDate(order.created_at)} • Payment:{" "}
              <span className="font-semibold uppercase text-ink">
                {order.payment_status}
              </span>
            </p>
          </div>
          <span className="rounded-full bg-maroon px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-ivory">
            {order.status.replace("_", " ")}
          </span>
        </div>

        {/* Progress Timeline */}
        {currentIdx >= 0 && (
          <div className="mt-8 grid grid-cols-5 gap-2 text-center text-[11px]">
            {TRACKING_STEPS.map((step, idx) => (
              <div key={step} className="flex flex-col items-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                    idx <= currentIdx
                      ? "border-maroon bg-maroon text-ivory"
                      : "border-champagne bg-ivory text-ink-muted"
                  }`}
                >
                  {idx === 3 ? (
                    <Truck className="h-3.5 w-3.5" />
                  ) : (
                    <Package className="h-3.5 w-3.5" />
                  )}
                </div>
                <span className="mt-1.5 capitalize text-ink">{step}</span>
              </div>
            ))}
          </div>
        )}

        {order.tracking_number && (
          <div className="mt-6 rounded-xl border border-champagne bg-ivory p-4 text-xs">
            <strong>Shipment Tracking:</strong> {order.carrier_name ?? "BlueDart Luxury"}{" "}
            — <span className="font-mono">{order.tracking_number}</span>
          </div>
        )}

        <div className="mt-8 space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-maroon">
            Couture Items
          </h2>
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex justify-between rounded-xl border border-champagne bg-ivory p-4 text-sm"
            >
              <div>
                <p className="font-semibold text-ink">{item.product_name}</p>
                <p className="text-xs text-ink-muted">
                  {item.variant_label} × {item.quantity}
                </p>
                {item.custom_measurements_snapshot && (
                  <p className="mt-1 text-xs text-maroon">
                    Tailored with bespoke bridal measurements
                  </p>
                )}
              </div>
              <span className="font-semibold text-maroon">
                {formatINR(item.line_total)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap justify-between gap-4 border-t border-champagne pt-6 text-sm">
          <div>
            <p className="font-semibold text-ink">Delivery Address</p>
            <p className="text-xs text-ink-muted">
              {order.shipping_address.recipient_name} — {order.shipping_address.line1},{" "}
              {order.shipping_address.city}, {order.shipping_address.state}{" "}
              {order.shipping_address.postal_code}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-ink-muted">Total Paid</p>
            <p className="text-xl font-semibold text-maroon">
              {formatINR(order.total_amount)}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          {!["shipped", "delivered", "cancelled", "refunded"].includes(order.status) && (
            <button
              type="button"
              onClick={() => void handleCancel()}
              className="rounded-full border border-maroon px-5 py-2 text-xs font-semibold uppercase tracking-widest text-maroon hover:bg-champagne-light"
            >
              Cancel Order
            </button>
          )}
          <Link
            href="/account"
            className="rounded-full bg-maroon px-6 py-2 text-xs font-semibold uppercase tracking-widest text-ivory"
          >
            Back to My Account
          </Link>
        </div>

        {order.status === "delivered" && (
          <form
            onSubmit={handleReturn}
            className="mt-6 rounded-xl border border-champagne bg-ivory p-4"
          >
            <label className="block text-xs font-semibold uppercase tracking-wider text-maroon">
              Request Exchange / Return
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                required
                minLength={5}
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="Describe reason for return or size exchange..."
                className="flex-1 rounded-lg border border-champagne px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-lg bg-maroon px-4 py-2 text-xs font-semibold text-ivory"
              >
                Submit
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
