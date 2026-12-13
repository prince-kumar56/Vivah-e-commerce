import React, { Suspense } from "react";
import { CatalogBrowser } from "@/features/catalog/CatalogBrowser";

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading couture...</div>}>
      <CatalogBrowser
        title="All Couture & Bridal Collections"
        subtitle="Explore handcrafted bridal lehengas, festive sarees, engagement gowns, and heirloom wedding jewellery."
      />
    </Suspense>
  );
}
