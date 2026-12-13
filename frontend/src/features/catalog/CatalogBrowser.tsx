"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useCallback, useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import {
  getFilterMetadata,
  listProducts,
  type ProductQueryParams,
} from "@/services/catalog";
import type { FilterMetadata, ProductSummary } from "@/types";
import { formatINR } from "@/utils/format";

interface CatalogBrowserProps {
  categorySlug?: string;
  title: string;
  subtitle?: string;
}

const BUDGET_PRESETS = [
  { label: "Under ₹35,000", max: 35000 },
  { label: "Under ₹65,000", max: 65000 },
  { label: "Under ₹1,25,000", max: 125000 },
];

export function CatalogBrowser({
  categorySlug,
  title,
  subtitle,
}: CatalogBrowserProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filtersMeta, setFiltersMeta] = useState<FilterMetadata | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [occasion, setOccasion] = useState(searchParams.get("occasion") ?? "");
  const [color, setColor] = useState(searchParams.get("color") ?? "");
  const [fabric, setFabric] = useState(searchParams.get("fabric") ?? "");
  const [size, setSize] = useState(searchParams.get("size") ?? "");
  const [embroidery, setEmbroidery] = useState(
    searchParams.get("embroidery_type") ?? "",
  );
  const [designer, setDesigner] = useState(searchParams.get("designer") ?? "");
  const [availability, setAvailability] = useState(
    searchParams.get("availability") ?? "",
  );
  const [ratingMin, setRatingMin] = useState(searchParams.get("rating_min") ?? "");
  const [priceMin, setPriceMin] = useState(searchParams.get("price_min") ?? "");
  const [priceMax, setPriceMax] = useState(searchParams.get("price_max") ?? "");
  const [sort, setSort] = useState(searchParams.get("sort") ?? "featured");
  const [page, setPage] = useState(Number(searchParams.get("page") ?? 1));

  useEffect(() => {
    setSearch(searchParams.get("search") ?? "");
    setOccasion(searchParams.get("occasion") ?? "");
    setColor(searchParams.get("color") ?? "");
    setDesigner(searchParams.get("designer") ?? "");
    setSort(searchParams.get("sort") ?? "featured");
  }, [searchParams]);

  useEffect(() => {
    void getFilterMetadata()
      .then(setFiltersMeta)
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params: ProductQueryParams = {
        category: categorySlug,
        search: search || undefined,
        occasion: occasion || undefined,
        color: color || undefined,
        fabric: fabric || undefined,
        size: size || undefined,
        embroidery_type: embroidery || undefined,
        designer: designer || undefined,
        availability: availability || undefined,
        rating_min: ratingMin ? Number(ratingMin) : undefined,
        price_min: priceMin ? Number(priceMin) : undefined,
        price_max: priceMax ? Number(priceMax) : undefined,
        sort,
        page,
        limit: 12,
      };
      const res = await listProducts(params);
      setProducts(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } finally {
      setLoading(false);
    }
  }, [
    categorySlug,
    search,
    occasion,
    color,
    fabric,
    size,
    embroidery,
    designer,
    availability,
    ratingMin,
    priceMin,
    priceMax,
    sort,
    page,
  ]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const clearAllFilters = () => {
    setSearch("");
    setOccasion("");
    setColor("");
    setFabric("");
    setSize("");
    setEmbroidery("");
    setDesigner("");
    setAvailability("");
    setRatingMin("");
    setPriceMin("");
    setPriceMax("");
    setSort("featured");
    setPage(1);
    if (!categorySlug) router.replace("/shop");
  };

  const renderFilterControls = () => (
    <div className="space-y-6 text-sm">
      <div>
        <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-maroon">
          Search
        </label>
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Keyword, fabric, style..."
          className="mt-2 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm focus:border-maroon focus:outline-none"
        />
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-maroon">
          Budget Discovery
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {BUDGET_PRESETS.map((b) => (
            <button
              key={b.max}
              type="button"
              onClick={() => {
                setPriceMin("");
                setPriceMax(String(b.max));
                setPage(1);
              }}
              className={`rounded-full border px-3 py-1 text-xs ${
                priceMax === String(b.max)
                  ? "border-maroon bg-maroon text-ivory"
                  : "border-champagne bg-ivory text-ink hover:border-maroon"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={priceMin}
            onChange={(e) => {
              setPriceMin(e.target.value);
              setPage(1);
            }}
            placeholder="Min ₹"
            className="rounded-lg border border-champagne bg-ivory px-2.5 py-1.5 text-xs"
          />
          <input
            type="number"
            min={0}
            value={priceMax}
            onChange={(e) => {
              setPriceMax(e.target.value);
              setPage(1);
            }}
            placeholder="Max ₹"
            className="rounded-lg border border-champagne bg-ivory px-2.5 py-1.5 text-xs"
          />
        </div>
      </div>

      {filtersMeta && (
        <>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-maroon">
              Occasion
            </label>
            <select
              value={occasion}
              onChange={(e) => {
                setOccasion(e.target.value);
                setPage(1);
              }}
              className="mt-2 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
            >
              <option value="">All Occasions</option>
              {filtersMeta.occasions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-maroon">
              Color Palette
            </label>
            <select
              value={color}
              onChange={(e) => {
                setColor(e.target.value);
                setPage(1);
              }}
              className="mt-2 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
            >
              <option value="">All Colors</option>
              {filtersMeta.colors.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-maroon">
              Size
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {filtersMeta.sizes.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSize(size === s.code ? "" : s.code);
                    setPage(1);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-xs ${
                    size === s.code
                      ? "border-maroon bg-maroon text-ivory"
                      : "border-champagne bg-ivory text-ink"
                  }`}
                >
                  {s.code}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-maroon">
              Fabric
            </label>
            <select
              value={fabric}
              onChange={(e) => {
                setFabric(e.target.value);
                setPage(1);
              }}
              className="mt-2 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
            >
              <option value="">All Fabrics</option>
              {filtersMeta.fabrics.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-maroon">
              Embroidery Type
            </label>
            <select
              value={embroidery}
              onChange={(e) => {
                setEmbroidery(e.target.value);
                setPage(1);
              }}
              className="mt-2 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
            >
              <option value="">All Craftsmanship</option>
              {filtersMeta.embroidery_types.map((em) => (
                <option key={em} value={em}>
                  {em}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-maroon">
              Designer
            </label>
            <select
              value={designer}
              onChange={(e) => {
                setDesigner(e.target.value);
                setPage(1);
              }}
              className="mt-2 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
            >
              <option value="">All Designers</option>
              {filtersMeta.designers.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </>
      )}

      <div>
        <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-maroon">
          Customer Rating
        </label>
        <select
          value={ratingMin}
          onChange={(e) => {
            setRatingMin(e.target.value);
            setPage(1);
          }}
          className="mt-2 w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
        >
          <option value="">Any Rating</option>
          <option value="4.5">4.5★ &amp; above</option>
          <option value="4">4.0★ &amp; above</option>
        </select>
      </div>

      <label className="flex items-center gap-2 text-xs text-ink">
        <input
          type="checkbox"
          checked={availability === "in_stock"}
          onChange={(e) => {
            setAvailability(e.target.checked ? "in_stock" : "");
            setPage(1);
          }}
          className="rounded border-champagne text-maroon focus:ring-maroon"
        />
        In Stock &amp; Ready to Craft Only
      </label>

      <button
        type="button"
        onClick={clearAllFilters}
        className="w-full rounded-full border border-maroon py-2 text-xs font-semibold uppercase tracking-widest text-maroon hover:bg-champagne-light"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-champagne pb-8">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold-dark">
          Vivaah Couture Archive
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-maroon sm:text-5xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-3 max-w-2xl text-sm text-ink-muted">{subtitle}</p>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-champagne bg-ivory-warm px-4 py-2 text-xs font-semibold uppercase tracking-wider text-maroon lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
          <p className="text-xs text-ink-muted">
            Showing <span className="font-semibold text-ink">{total}</span> couture
            piece{total === 1 ? "" : "s"}
            {priceMax ? ` • Up to ${formatINR(priceMax)}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="text-xs text-ink-muted">
            Sort by:
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-champagne bg-ivory-warm px-4 py-2 text-xs font-medium text-ink focus:border-maroon focus:outline-none"
          >
            <option value="featured">Featured Curations</option>
            <option value="newest">Newest Arrivals</option>
            <option value="bestselling">Bestselling</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        <aside className="hidden rounded-2xl border border-champagne bg-ivory-warm p-6 lg:col-span-3 lg:block lg:self-start">
          {renderFilterControls()}
        </aside>

        <section className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="aspect-[3/4] animate-pulse rounded-xl bg-champagne-light"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-champagne bg-ivory-warm p-12 text-center">
              <p className="font-serif text-3xl text-maroon">
                No matching couture pieces found
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                Try relaxing a color, fabric, or price filter to explore more designs.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-6 rounded-full bg-maroon px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-ivory"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-full border border-champagne px-4 py-2 text-xs disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="px-3 text-xs text-ink-muted">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-full border border-champagne px-4 py-2 text-xs disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative z-10 h-full w-80 max-w-full overflow-y-auto bg-ivory p-6">
            <div className="mb-5 flex items-center justify-between border-b border-champagne pb-3">
              <h2 className="font-serif text-2xl text-maroon">Refine Couture</h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderFilterControls()}
          </div>
        </div>
      )}
    </div>
  );
}
