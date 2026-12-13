"use client";

import { ArrowRight, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { useToast } from "@/hooks/ToastContext";
import { subscribeNewsletter } from "@/services/auth";
import {
  getPersonalizedRecommendations,
  getRecentlyViewed,
  getTrendingRecommendations,
} from "@/services/cart";
import { listCategories, listProducts } from "@/services/catalog";
import type { Category, ProductSummary } from "@/types";
import {
  ALL_CATEGORIES,
  SHOP_BY_COLOR,
  SHOP_BY_OCCASION,
} from "@/utils/categories";

const TESTIMONIALS = [
  {
    name: "Ananya & Rohan Malhotra",
    location: "Udaipur Destination Wedding",
    quote:
      "My crimson zardozi lehenga felt weightless through five hours of pheras. The custom blouse fitting from Vivaah Couture was immaculate down to the last millimetre.",
  },
  {
    name: "Dr. Kavya Iyer",
    location: "Chennai Reception",
    quote:
      "The midnight wine velvet lehenga arrived ahead of schedule in museum-grade muslin packaging. Every guest asked which heritage atelier crafted it.",
  },
  {
    name: "Niharika Bansal",
    location: "New Delhi Engagement",
    quote:
      "Shopping online for bridal couture felt effortless—from zoomable fabric close-ups to bespoke measurement notes and verified delivery tracking.",
  },
];

const EDITORIAL_LOOKBOOK = [
  {
    title: "The Royal Pheras Edit",
    image: "/images/catalog/bridal-crimson-zardozi.jpg",
    href: "/collections/bridal-lehengas",
  },
  {
    title: "Candlelit Reception Velvets",
    image: "/images/catalog/reception-wine-velvet.jpg",
    href: "/collections/reception-wear",
  },
  {
    title: "Ivory & Champagne Soirées",
    image: "/images/catalog/bridal-ivory-pearl.jpg",
    href: "/collections/engagement-outfits",
  },
  {
    title: "Sunlit Haldi & Mehendi",
    image: "/images/catalog/mehendi-emerald-organza.jpg",
    href: "/collections/mehendi-outfits",
  },
  {
    title: "Evening Cocktail Couture",
    image: "/images/catalog/party-black-gold-cape.jpg",
    href: "/collections/party-wear-dresses",
  },
];

const FEATURED_DESIGNERS = [
  {
    name: "Aaravya Sen Couture",
    specialty: "Heritage Zardozi & Banarasi Weaves",
    image: "/images/catalog/bridal-emerald-velvet.jpg",
  },
  {
    name: "Vivaah Atelier",
    specialty: "Party Couture, Cocktail Gowns & Bridal Drapes",
    image: "/images/catalog/party-black-gold-cape.jpg",
  },
  {
    name: "Meher & Co.",
    specialty: "Ivory Pearl & Sculpted Indo-Western",
    image: "/images/catalog/indowestern-ivory-jacket.jpg",
  },
  {
    name: "Ruhani Studio",
    specialty: "Botanical Organza & Chanderi Trousseau",
    image: "/images/catalog/haldi-saffron-sharara.jpg",
  },
];

export function HomeClient() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<ProductSummary[]>([]);
  const [partyWear, setPartyWear] = useState<ProductSummary[]>([]);
  const [newArrivals, setNewArrivals] = useState<ProductSummary[]>([]);
  const [bestsellers, setBestsellers] = useState<ProductSummary[]>([]);
  const [trending, setTrending] = useState<ProductSummary[]>([]);
  const [personalized, setPersonalized] = useState<ProductSummary[]>([]);
  const [recent, setRecent] = useState<ProductSummary[]>([]);
  const [newsletterEmail, setNewsletterEmail] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        const [cats, featRes, partyRes, newRes, bestRes, trendRes, persRes, recRes] =
          await Promise.all([
            listCategories(),
            listProducts({ category: "bridal-lehengas", limit: 4 }),
            listProducts({ occasion: "Cocktail", limit: 8 }),
            listProducts({ new_arrival: true, sort: "newest", limit: 8 }),
            listProducts({ bestseller: true, sort: "bestselling", limit: 8 }),
            getTrendingRecommendations(8),
            getPersonalizedRecommendations(4),
            getRecentlyViewed(4),
          ]);
        setCategories(cats);
        setFeatured(featRes.items);
        setPartyWear(partyRes.items);
        setNewArrivals(newRes.items);
        setBestsellers(bestRes.items);
        setTrending(trendRes);
        setPersonalized(persRes);
        setRecent(recRes);
      } catch {
        // Storefront renders graceful layout even if API is initializing
      }
    })();
  }, []);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    try {
      const res = await subscribeNewsletter(newsletterEmail.trim());
      showToast(res.message, "success");
      setNewsletterEmail("");
    } catch {
      showToast("Could not register subscription right now.", "error");
    }
  };

  return (
    <div className="bg-ivory">
      {/* 1. Luxury Promotional Hero */}
      <section className="relative overflow-hidden border-b border-champagne bg-maroon-deep text-ivory">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/5 px-4 py-1.5 text-[11px] uppercase tracking-[0.25em] text-gold-muted">
              <Sparkles className="h-3.5 w-3.5" />
              Bridal Couture Collection 2026
            </span>
            <h1 className="mt-6 font-serif text-5xl font-semibold leading-[1.08] tracking-tight text-ivory sm:text-6xl lg:text-7xl">
              Heirloom Silhouettes for Sacred Celebrations
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-champagne/85">
              Discover hand-embroidered zardozi bridal lehengas, luminous
              engagement drapes, and bespoke tailored couture crafted for the
              modern Indian bride and her celebration circle.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/collections/bridal-lehengas"
                className="inline-flex items-center gap-2 rounded-full bg-gold px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-maroon-deep transition hover:bg-champagne"
              >
                Explore Bridal Lehengas
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/shop"
                className="inline-flex items-center rounded-full border border-champagne/50 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-ivory transition hover:border-gold hover:text-gold-muted"
              >
                Shop All Couture
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-6">
            <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-gold/30">
              <img
                src="/images/catalog/bridal-crimson-zardozi.jpg"
                alt="Crimson bridal zardozi lehenga"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="mt-8 aspect-[3/4] overflow-hidden rounded-2xl border border-gold/30">
              <img
                src="/images/catalog/engagement-champagne.jpg"
                alt="Champagne mirrorwork Indian engagement couture"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Bridal Collection Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
              Curated Atelier Edit
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-maroon">
              Bridal Collection Highlights
            </h2>
          </div>
          <Link
            href="/collections/bridal-lehengas"
            className="text-xs font-semibold uppercase tracking-[0.2em] text-maroon underline underline-offset-4"
          >
            View Bridal Edit
          </Link>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 3. Shop By Occasion */}
      <section className="border-y border-champagne bg-ivory-warm py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
              Ceremony Dressing
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-maroon">
              Shop by Occasion
            </h2>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {SHOP_BY_OCCASION.map((occ) => (
              <Link
                key={occ.slug}
                href={`/shop?occasion=${encodeURIComponent(occ.slug)}`}
                className="group rounded-xl border border-champagne bg-ivory p-6 text-center transition hover:border-maroon hover:shadow-md"
              >
                <p className="font-serif text-2xl font-semibold text-maroon group-hover:text-wine">
                  {occ.label}
                </p>
                <p className="mt-1 text-xs text-ink-muted">{occ.subtitle}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Party Wear & Cocktail Glamour */}
      {partyWear.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
                Cocktail, Sangeet &amp; Afterparty Edit
              </p>
              <h2 className="mt-2 font-serif text-4xl font-semibold text-maroon">
                Party Wear &amp; Evening Couture
              </h2>
            </div>
            <Link
              href="/collections/party-wear-dresses"
              className="text-xs font-semibold uppercase tracking-[0.2em] text-maroon underline underline-offset-4"
            >
              Shop Party Wear
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {partyWear.map((p) => (
              <ProductCard key={`party-${p.id}`} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* 5. New Arrivals */}
      <section className="border-t border-champagne bg-ivory-warm/50 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
              Fresh From The Loom
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-maroon">
              New Arrivals
            </h2>
          </div>
          <Link
            href="/shop?sort=newest"
            className="text-xs font-semibold uppercase tracking-[0.2em] text-maroon underline underline-offset-4"
          >
            Explore New In
          </Link>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {newArrivals.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 5. Wedding Season Collections (All 12 Categories) */}
      <section className="border-y border-champagne bg-champagne-light/45 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
              Twelve Signature Worlds
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-maroon">
              Wedding Season Collections
            </h2>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {(categories.length ? categories : ALL_CATEGORIES).map((cat) => (
              <Link
                key={cat.slug}
                href={`/collections/${cat.slug}`}
                className="group relative overflow-hidden rounded-xl border border-champagne bg-ivory p-5 transition hover:border-maroon"
              >
                {"image_url" in cat && cat.image_url && (
                  <div className="mb-4 aspect-[4/3] overflow-hidden rounded-lg">
                    <img
                      src={cat.image_url}
                      alt={cat.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                )}
                <h3 className="font-serif text-xl font-semibold text-maroon">
                  {cat.name}
                </h3>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-gold-dark">
                  Discover <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Bestselling Lehengas */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
              Most Coveted Pieces
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-maroon">
              Bestselling Lehengas &amp; Couture
            </h2>
          </div>
          <Link
            href="/shop?sort=bestselling"
            className="text-xs font-semibold uppercase tracking-[0.2em] text-maroon underline underline-offset-4"
          >
            View Bestsellers
          </Link>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {bestsellers.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 7. Shop By Color */}
      <section className="border-y border-champagne bg-ivory-warm py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
              Bridal Palette
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-maroon">
              Shop by Color
            </h2>
          </div>
          <div className="mt-9 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
            {SHOP_BY_COLOR.map((c) => (
              <Link
                key={c.name}
                href={`/shop?color=${encodeURIComponent(c.name)}`}
                className="flex flex-col items-center rounded-xl border border-champagne bg-ivory p-5 transition hover:border-maroon"
              >
                <span
                  style={{ backgroundColor: c.hex }}
                  className="h-12 w-12 rounded-full border border-champagne shadow-inner"
                />
                <span className="mt-3 text-xs font-medium text-ink">{c.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Featured Designer Collections */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
            Master Craftsmanship
          </p>
          <h2 className="mt-2 font-serif text-4xl font-semibold text-maroon">
            Featured Designer Collections
          </h2>
        </div>
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_DESIGNERS.map((d) => (
            <Link
              key={d.name}
              href={`/shop?designer=${encodeURIComponent(d.name)}`}
              className="group overflow-hidden rounded-2xl border border-champagne bg-ivory-warm"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={d.image}
                  alt={d.name}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
              </div>
              <div className="p-6">
                <h3 className="font-serif text-2xl font-semibold text-maroon">
                  {d.name}
                </h3>
                <p className="mt-1 text-sm text-ink-muted">{d.specialty}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 9. Trending Outfits & Personalized Recommendations */}
      <section className="border-t border-champagne bg-ivory-warm py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
                Curated For This Season
              </p>
              <h2 className="mt-2 font-serif text-4xl font-semibold text-maroon">
                Trending Outfits
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-xs font-semibold uppercase tracking-[0.2em] text-maroon underline underline-offset-4"
            >
              Shop Trending
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {trending.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {personalized.length > 0 && (
            <div className="mt-16 border-t border-champagne pt-14">
              <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
                Tailored To Your Taste
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-maroon">
                Recommended For You
              </h2>
              <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
                {personalized.map((p) => (
                  <ProductCard key={`rec-${p.id}`} product={p} />
                ))}
              </div>
            </div>
          )}

          {recent.length > 0 && (
            <div className="mt-16 border-t border-champagne pt-14">
              <h2 className="font-serif text-3xl font-semibold text-maroon">
                Recently Viewed
              </h2>
              <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
                {recent.map((p) => (
                  <ProductCard key={`recent-${p.id}`} product={p} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 10. Customer Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
            Bridal Diaries
          </p>
          <h2 className="mt-2 font-serif text-4xl font-semibold text-maroon">
            Words From Our Brides
          </h2>
        </div>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {TESTIMONIALS.map((item) => (
            <blockquote
              key={item.name}
              className="rounded-2xl border border-champagne bg-ivory-warm p-8"
            >
              <div className="flex gap-1 text-gold">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-gold" />
                ))}
              </div>
              <p className="mt-4 font-serif text-xl italic leading-relaxed text-ink">
                &ldquo;{item.quote}&rdquo;
              </p>
              <footer className="mt-6 border-t border-champagne pt-4">
                <p className="text-sm font-semibold text-maroon">{item.name}</p>
                <p className="text-xs text-ink-muted">{item.location}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* 11. Instagram-Inspired Editorial Gallery */}
      <section className="border-t border-champagne bg-ivory-warm py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
                @vivaahcouture.atelier
              </p>
              <h2 className="mt-2 font-serif text-4xl font-semibold text-maroon">
                The Bridal Lookbook
              </h2>
            </div>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {EDITORIAL_LOOKBOOK.map((shot) => (
              <Link
                key={shot.title}
                href={shot.href}
                className="group relative aspect-[3/4] overflow-hidden rounded-xl border border-champagne"
              >
                <img
                  src={shot.image}
                  alt={shot.title}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-4">
                  <p className="font-serif text-base font-medium text-ivory">
                    {shot.title}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 12. Newsletter Subscription Band */}
      <section className="border-t border-champagne bg-champagne-light py-14">
        <div className="mx-auto max-w-2xl px-4 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
            Atelier Invitations
          </p>
          <h2 className="mt-2 font-serif text-4xl font-semibold text-maroon">
            Join the Vivaah Couture Inner Circle
          </h2>
          <p className="mt-3 text-sm text-ink-muted">
            Receive early access to bridal trunk shows, festive drops, and private
            styling appointments.
          </p>
          <form
            onSubmit={handleNewsletter}
            className="mt-6 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 rounded-full border border-champagne bg-ivory px-5 py-3 text-sm text-ink focus:border-maroon focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-maroon px-8 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-maroon-deep"
            >
              Subscribe
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
