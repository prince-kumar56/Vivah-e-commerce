"use client";

import { Bell, LogOut, MapPin, Package, Ruler, Trash2, User } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useCallback, useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { useAuth } from "@/hooks/AuthContext";
import { useToast } from "@/hooks/ToastContext";
import {
  createAddress,
  createMeasurement,
  deleteAddress,
  listAddresses,
  listMeasurements,
  listNotifications,
  updateAddress,
  updateProfile,
} from "@/services/auth";
import { listOrders, listWishlist } from "@/services/cart";
import type {
  Address,
  CustomMeasurement,
  NotificationItem,
  Order,
  WishlistItem,
} from "@/types";
import { formatDate, formatINR } from "@/utils/format";

function AccountDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, logout, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState(searchParams.get("tab") ?? "orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [measurements, setMeasurements] = useState<CustomMeasurement[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [addrForm, setAddrForm] = useState({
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

  const [measForm, setMeasForm] = useState({
    profile_name: "Bridal Trousseau Fit",
    unit: "inches" as const,
    bust: "",
    waist: "",
    hip: "",
    shoulder: "",
    lehenga_length: "",
    sleeve_length: "",
    blouse_notes: "",
  });

  const loadData = useCallback(async () => {
    if (!user) return;
    setFullName(user.full_name);
    setPhone(user.phone ?? "");
    try {
      const [ord, addr, wish, meas, notes] = await Promise.all([
        listOrders(),
        listAddresses(),
        listWishlist(),
        listMeasurements(),
        listNotifications(),
      ]);
      setOrders(ord);
      setAddresses(addr);
      setWishlist(wish);
      setMeasurements(meas);
      setNotifications(notes);
    } catch {
      // Ignore transient load error
    }
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-serif text-4xl text-maroon">Member Account</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Please sign in to access your orders, saved addresses, and bridal
          measurement profiles.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-full bg-maroon px-8 py-3 text-xs font-semibold uppercase tracking-widest text-ivory"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({ full_name: fullName, phone });
    await refreshUser();
    showToast("Profile updated", "success");
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await createAddress(addrForm);
    setAddresses((prev) => [created, ...prev]);
    setAddrForm({ ...addrForm, recipient_name: "", phone: "", line1: "", city: "", state: "", postal_code: "" });
    showToast("Address saved", "success");
  };

  const handleAddMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await createMeasurement({
      profile_name: measForm.profile_name,
      unit: measForm.unit,
      bust: measForm.bust ? Number(measForm.bust) : undefined,
      waist: measForm.waist ? Number(measForm.waist) : undefined,
      hip: measForm.hip ? Number(measForm.hip) : undefined,
      shoulder: measForm.shoulder ? Number(measForm.shoulder) : undefined,
      lehenga_length: measForm.lehenga_length
        ? Number(measForm.lehenga_length)
        : undefined,
      sleeve_length: measForm.sleeve_length
        ? Number(measForm.sleeve_length)
        : undefined,
      blouse_notes: measForm.blouse_notes || undefined,
    });
    setMeasurements((prev) => [created, ...prev]);
    showToast("Measurement profile saved", "success");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-champagne pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-dark">
            Personal Atelier Account
          </p>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-maroon">
            Welcome, {user?.full_name}
          </h1>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            showToast("Signed out", "info");
            router.push("/");
          }}
          className="inline-flex items-center gap-2 rounded-full border border-maroon px-5 py-2 text-xs font-semibold uppercase tracking-widest text-maroon hover:bg-champagne-light"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {[
          { id: "orders", label: "Orders & Tracking", icon: Package },
          { id: "wishlist", label: `Wishlist (${wishlist.length})`, icon: User },
          { id: "addresses", label: "Saved Addresses", icon: MapPin },
          { id: "measurements", label: "Bridal Measurements", icon: Ruler },
          { id: "notifications", label: `Alerts (${notifications.length})`, icon: Bell },
          { id: "profile", label: "Profile", icon: User },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
              tab === item.id
                ? "bg-maroon text-ivory"
                : "border border-champagne bg-ivory-warm text-ink hover:border-maroon"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === "orders" && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="rounded-2xl border border-champagne bg-ivory-warm p-10 text-center">
                <p className="font-serif text-2xl text-maroon">No orders yet</p>
                <Link
                  href="/shop"
                  className="mt-4 inline-block rounded-full bg-maroon px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-ivory"
                >
                  Explore Couture
                </Link>
              </div>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-champagne bg-ivory-warm p-6"
                >
                  <div>
                    <p className="font-serif text-2xl font-semibold text-maroon">
                      {ord.order_number}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {formatDate(ord.created_at)} • {ord.items.length} item(s) •
                      Status:{" "}
                      <span className="font-semibold uppercase text-ink">
                        {ord.status.replace("_", " ")}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-semibold text-maroon">
                      {formatINR(ord.total_amount)}
                    </span>
                    <Link
                      href={`/orders/${ord.order_number}`}
                      className="rounded-full border border-maroon px-5 py-2 text-xs font-semibold uppercase tracking-wider text-maroon hover:bg-champagne-light"
                    >
                      Track / Details
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "wishlist" && (
          <div>
            {wishlist.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Your wishlist is empty. Tap the heart icon on any couture piece to
                save it here.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
                {wishlist.map((w) => (
                  <ProductCard key={w.id} product={w.product} />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "addresses" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="flex items-start justify-between rounded-2xl border border-champagne bg-ivory-warm p-5"
                >
                  <div className="text-sm">
                    <p className="font-semibold text-maroon">
                      {addr.label} — {addr.recipient_name}
                    </p>
                    <p className="mt-1 text-ink-muted">
                      {addr.line1}, {addr.city}, {addr.state} {addr.postal_code}
                    </p>
                    <p className="text-xs text-ink-muted">{addr.phone}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const updated = await updateAddress(addr.id, {
                          is_default: true,
                        });
                        setAddresses((prev) =>
                          prev.map((a) => ({
                            ...a,
                            is_default: a.id === updated.id,
                          })),
                        );
                        showToast("Default address updated", "success");
                      }}
                      className="text-[11px] font-semibold text-maroon underline"
                    >
                      {addr.is_default ? "Default" : "Set Default"}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteAddress(addr.id);
                        setAddresses((prev) => prev.filter((a) => a.id !== addr.id));
                        showToast("Address removed", "info");
                      }}
                      className="text-ink-muted hover:text-maroon"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddAddress}
              className="grid gap-3 rounded-2xl border border-champagne bg-ivory-warm p-6 sm:grid-cols-2 lg:col-span-6"
            >
              <h2 className="font-serif text-2xl font-semibold text-maroon sm:col-span-2">
                Add New Address
              </h2>
              <input
                required
                placeholder="Recipient Name"
                value={addrForm.recipient_name}
                onChange={(e) =>
                  setAddrForm({ ...addrForm, recipient_name: e.target.value })
                }
                className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Phone"
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Address Line 1"
                value={addrForm.line1}
                onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm sm:col-span-2"
              />
              <input
                required
                placeholder="City"
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="State"
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Postal Code"
                value={addrForm.postal_code}
                onChange={(e) =>
                  setAddrForm({ ...addrForm, postal_code: e.target.value })
                }
                className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm sm:col-span-2"
              />
              <button
                type="submit"
                className="rounded-full bg-maroon py-3 text-xs font-semibold uppercase tracking-widest text-ivory sm:col-span-2"
              >
                Save Address
              </button>
            </form>
          </div>
        )}

        {tab === "measurements" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              {measurements.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-champagne bg-ivory-warm p-5 text-sm"
                >
                  <p className="font-serif text-xl font-semibold text-maroon">
                    {m.profile_name} ({m.unit})
                  </p>
                  <p className="mt-2 text-xs text-ink-muted">
                    Bust: {m.bust ?? "-"} • Waist: {m.waist ?? "-"} • Hip:{" "}
                    {m.hip ?? "-"} • Shoulder: {m.shoulder ?? "-"} • Lehenga Length:{" "}
                    {m.lehenga_length ?? "-"}
                  </p>
                  {m.blouse_notes && (
                    <p className="mt-1 text-xs text-ink">Notes: {m.blouse_notes}</p>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddMeasurement}
              className="grid gap-3 rounded-2xl border border-champagne bg-ivory-warm p-6 sm:grid-cols-3 lg:col-span-6"
            >
              <h2 className="font-serif text-2xl font-semibold text-maroon sm:col-span-3">
                Save Bridal Measurement Profile
              </h2>
              <input
                required
                placeholder="Profile Name"
                value={measForm.profile_name}
                onChange={(e) =>
                  setMeasForm({ ...measForm, profile_name: e.target.value })
                }
                className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm sm:col-span-3"
              />
              {[
                { key: "bust", label: "Bust (in)" },
                { key: "waist", label: "Waist (in)" },
                { key: "hip", label: "Hip (in)" },
                { key: "shoulder", label: "Shoulder (in)" },
                { key: "lehenga_length", label: "Lehenga Length (in)" },
                { key: "sleeve_length", label: "Sleeve Length (in)" },
              ].map((f) => (
                <input
                  key={f.key}
                  type="number"
                  step="0.5"
                  placeholder={f.label}
                  value={measForm[f.key as keyof typeof measForm]}
                  onChange={(e) =>
                    setMeasForm({ ...measForm, [f.key]: e.target.value })
                  }
                  className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
                />
              ))}
              <textarea
                rows={2}
                placeholder="Blouse customization notes..."
                value={measForm.blouse_notes}
                onChange={(e) =>
                  setMeasForm({ ...measForm, blouse_notes: e.target.value })
                }
                className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs sm:col-span-3"
              />
              <button
                type="submit"
                className="rounded-full bg-maroon py-3 text-xs font-semibold uppercase tracking-widest text-ivory sm:col-span-3"
              >
                Save Measurements
              </button>
            </form>
          </div>
        )}

        {tab === "notifications" && (
          <div className="space-y-3">
            {notifications.length === 0 ? (
              <p className="text-sm text-ink-muted">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl border border-champagne bg-ivory-warm p-5"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-serif text-xl font-semibold text-maroon">
                      {n.title}
                    </p>
                    <span className="text-xs text-ink-muted">
                      {formatDate(n.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-ink-muted">{n.message}</p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "profile" && (
          <form
            onSubmit={handleProfileSave}
            className="max-w-lg space-y-4 rounded-2xl border border-champagne bg-ivory-warm p-6"
          >
            <h2 className="font-serif text-2xl font-semibold text-maroon">
              Profile Information
            </h2>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink">
                Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-maroon px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-ivory"
            >
              Update Profile
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading account...</div>}>
      <AccountDashboard />
    </Suspense>
  );
}
