"use client";

import Link from "next/link";
import React, { useState } from "react";
import { useToast } from "@/hooks/ToastContext";
import { subscribeNewsletter } from "@/services/auth";
import { ALL_CATEGORIES } from "@/utils/categories";

export function Footer() {
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await subscribeNewsletter(email.trim());
      showToast(res.message, "success");
      setEmail("");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not subscribe right now",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-champagne bg-maroon-deep text-champagne-light">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-serif text-3xl font-semibold tracking-[0.14em] text-ivory">
              VIVAAH COUTURE
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-champagne/80">
              Celebrating timeless Indian bridal craftsmanship—handwoven silks,
              artisan zardozi, and bespoke tailoring for life&apos;s most sacred
              celebrations.
            </p>
            <form onSubmit={handleSubscribe} className="mt-6">
              <label className="block text-xs uppercase tracking-[0.2em] text-gold-muted">
                Private Trunk Show &amp; Bridal Previews
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full rounded-full border border-champagne/30 bg-white/10 px-4 py-2.5 text-sm text-ivory placeholder:text-champagne/60 focus:border-gold focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="shrink-0 rounded-full bg-gold px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-maroon-deep transition hover:bg-champagne disabled:opacity-60"
                >
                  {submitting ? "Joining..." : "Join"}
                </button>
              </div>
            </form>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-muted">
                Bridal &amp; Ceremonies
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-champagne/80">
                {ALL_CATEGORIES.slice(0, 6).map((cat) => (
                  <li key={cat.slug}>
                    <Link
                      href={`/collections/${cat.slug}`}
                      className="transition hover:text-ivory"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-muted">
                Couture &amp; Adornments
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-champagne/80">
                {ALL_CATEGORIES.slice(6).map((cat) => (
                  <li key={cat.slug}>
                    <Link
                      href={`/collections/${cat.slug}`}
                      className="transition hover:text-ivory"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-muted">
                Client Concierge
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-champagne/80">
                <li>
                  <Link href="/shop" className="transition hover:text-ivory">
                    Discover All Couture
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className="transition hover:text-ivory">
                    Shopping Bag
                  </Link>
                </li>
                <li>
                  <Link href="/account" className="transition hover:text-ivory">
                    Orders &amp; Custom Measurements
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="transition hover:text-ivory">
                    Member Sign In
                  </Link>
                </li>
                <li className="pt-2 text-xs text-champagne/60">
                  Flagship Atelier: Kala Ghoda, Mumbai &amp; Mehrauli, New Delhi
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-champagne/20 pt-8 text-xs text-champagne/60 sm:flex-row">
          <p>© {new Date().getFullYear()} Vivaah Couture. All rights reserved.</p>
          <p>Handcrafted Heritage • Insured Worldwide Shipping • Secure Razorpay Checkout</p>
        </div>
      </div>
    </footer>
  );
}
