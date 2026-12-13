"use client";

import { useParams } from "next/navigation";
import React, { Suspense, useEffect, useState } from "react";
import { CatalogBrowser } from "@/features/catalog/CatalogBrowser";
import { getCategoryBySlug } from "@/services/catalog";
import type { Category } from "@/types";
import { ALL_CATEGORIES } from "@/utils/categories";

export default function CategoryCollectionPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const fallback = ALL_CATEGORIES.find((c) => c.slug === slug);
  const [category, setCategory] = useState<Category | null>(null);

  useEffect(() => {
    if (!slug) return;
    void getCategoryBySlug(slug)
      .then(setCategory)
      .catch(() => setCategory(null));
  }, [slug]);

  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading collection...</div>}>
      <CatalogBrowser
        categorySlug={slug}
        title={category?.name ?? fallback?.name ?? "Couture Collection"}
        subtitle={
          category?.description ??
          "Handcrafted occasion ensembles tailored with traditional artistry and modern grace."
        }
      />
    </Suspense>
  );
}
