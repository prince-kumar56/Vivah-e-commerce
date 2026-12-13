"use client";

import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { useAuth } from "@/hooks/AuthContext";
import { useCart } from "@/hooks/CartContext";
import { ALL_CATEGORIES } from "@/utils/categories";

export function Navbar() {
  const router = useRouter();
  const { user } = useAuth();
  const { cart, setDrawerOpen, wishlistIds } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [collectionsOpen, setCollectionsOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(`/shop?search=${encodeURIComponent(trimmed)}`);
  };

  const bagCount = cart?.item_count ?? 0;

  return (
    <header className="sticky top-0 z-40 border-b border-champagne bg-ivory/95 backdrop-blur-md">
      <div className="bg-maroon-deep px-4 py-2 text-center text-[11px] uppercase tracking-[0.22em] text-champagne-light">
        Complimentary Bespoke Bridal Tailoring & Insured Delivery Above ₹25,000
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 lg:hidden">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-1.5 text-ink hover:bg-champagne-light"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>

        <Link href="/" className="flex flex-col items-center lg:items-start">
          <span className="font-serif text-2xl font-semibold tracking-[0.14em] text-maroon sm:text-3xl">
            VIVAAH COUTURE
          </span>
          <span className="text-[10px] uppercase tracking-[0.32em] text-gold-dark">
            Bridal &amp; Heritage Atelier
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-xs font-medium uppercase tracking-[0.16em] text-ink lg:flex">
          <Link href="/collections/bridal-lehengas" className="transition hover:text-maroon">
            Bridal
          </Link>
          <div
            className="relative"
            onMouseEnter={() => setCollectionsOpen(true)}
            onMouseLeave={() => setCollectionsOpen(false)}
          >
            <Link href="/shop" className="py-2 transition hover:text-maroon">
              Collections
            </Link>
            {collectionsOpen && (
              <div className="absolute left-0 top-full w-[540px] rounded-b-xl border border-champagne bg-ivory p-6 shadow-xl">
                <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-gold-dark">
                  Shop All 12 Couture Categories
                </p>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                  {ALL_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/collections/${cat.slug}`}
                      onClick={() => setCollectionsOpen(false)}
                      className="text-xs normal-case tracking-normal text-ink transition hover:text-maroon"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Link href="/collections/engagement-outfits" className="transition hover:text-maroon">
            Engagement
          </Link>
          <Link href="/collections/reception-wear" className="transition hover:text-maroon">
            Reception
          </Link>
          <Link href="/collections/party-wear-dresses" className="transition hover:text-maroon">
            Party Wear
          </Link>
          <Link href="/collections/designer-sarees" className="transition hover:text-maroon">
            Sarees
          </Link>
          <Link href="/collections/wedding-jewellery" className="transition hover:text-maroon">
            Jewellery
          </Link>
          {user?.role === "admin" && (
            <Link
              href="/admin"
              className="rounded-full border border-gold px-3 py-1 text-[11px] text-maroon hover:bg-champagne-light"
            >
              Admin Studio
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            aria-label="Search outfits"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="rounded-full p-2 text-ink transition hover:bg-champagne-light hover:text-maroon"
          >
            <Search className="h-5 w-5" />
          </button>

          <Link
            href={user ? "/account?tab=wishlist" : "/login"}
            aria-label="Wishlist"
            className="relative rounded-full p-2 text-ink transition hover:bg-champagne-light hover:text-maroon"
          >
            <Heart className="h-5 w-5" />
            {wishlistIds.size > 0 && (
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-maroon text-[10px] font-semibold text-ivory">
                {wishlistIds.size}
              </span>
            )}
          </Link>

          <Link
            href={user ? "/account" : "/login"}
            aria-label={user ? "Customer Account" : "Sign In"}
            className="rounded-full p-2 text-ink transition hover:bg-champagne-light hover:text-maroon"
          >
            <User className="h-5 w-5" />
          </Link>

          <button
            type="button"
            aria-label="Open shopping bag"
            onClick={() => setDrawerOpen(true)}
            className="relative rounded-full p-2 text-ink transition hover:bg-champagne-light hover:text-maroon"
          >
            <ShoppingBag className="h-5 w-5" />
            {bagCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-maroon px-1 text-[10px] font-semibold text-ivory">
                {bagCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-champagne bg-ivory-warm px-4 py-3">
          <form onSubmit={handleSearch} className="mx-auto flex max-w-2xl items-center gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bridal lehengas, zardozi, banarasi saree, emerald..."
              className="w-full rounded-full border border-champagne bg-ivory px-4 py-2 text-sm text-ink focus:border-maroon focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="rounded-full bg-maroon px-5 py-2 text-xs font-medium uppercase tracking-widest text-ivory hover:bg-maroon-deep"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full w-80 max-w-full flex-col overflow-y-auto bg-ivory p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-champagne pb-4">
              <span className="font-serif text-xl font-semibold tracking-wider text-maroon">
                VIVAAH COUTURE
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="p-1 text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 flex flex-col gap-3">
              <Link
                href="/shop"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-semibold uppercase tracking-widest text-maroon"
              >
                All Couture
              </Link>
              {ALL_CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/collections/${cat.slug}`}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm text-ink hover:text-maroon"
                >
                  {cat.name}
                </Link>
              ))}
              <hr className="my-2 border-champagne" />
              <Link
                href={user ? "/account" : "/login"}
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-ink"
              >
                {user ? `Account (${user.full_name})` : "Sign In / Register"}
              </Link>
              {user?.role === "admin" && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-maroon"
                >
                  Admin Studio
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
