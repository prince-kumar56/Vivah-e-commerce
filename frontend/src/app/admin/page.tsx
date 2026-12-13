"use client";

import {
  AlertTriangle,
  BarChart3,
  Edit3,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/AuthContext";
import { useToast } from "@/hooks/ToastContext";
import {
  createAdminCategory,
  createAdminProduct,
  deleteAdminProduct,
  getAdminAnalytics,
  getAdminAttributes,
  getAdminCustomerOrders,
  getAdminCustomers,
  getAdminOrders,
  getAdminProducts,
  updateAdminCustomerStatus,
  updateAdminInventory,
  updateAdminOrder,
  updateAdminProduct,
  uploadAdminProductImage,
} from "@/services/admin";
import type {
  AdminAnalytics,
  AdminCustomer,
  Category,
  Color,
  Order,
  ProductSummary,
  Size,
} from "@/types";
import { formatDate, formatINR } from "@/utils/format";

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<"analytics" | "products" | "orders" | "customers">(
    "analytics",
  );
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sizes, setSizes] = useState<Size[]>([]);
  const [colors, setColors] = useState<Color[]>([]);

  const [newProduct, setNewProduct] = useState({
    category_id: 1,
    name: "",
    sku: "",
    designer_name: "Vivaah Atelier",
    occasion: "Bridal",
    fabric: "Pure Silk",
    embroidery_type: "Zardozi",
    short_description: "",
    description: "",
    price: "",
    discount_price: "",
    image_url: "",
    size_id: 1,
    color_id: 1,
    quantity: "8",
  });

  const [editingProduct, setEditingProduct] = useState<{
    id: number;
    name: string;
    price: string;
    discount_price: string;
    short_description: string;
    is_featured: boolean;
    is_bestseller: boolean;
  } | null>(null);

  const [newCategory, setNewCategory] = useState({
    name: "",
    slug: "",
    description: "",
  });

  const [shippingDrafts, setShippingDrafts] = useState<
    Record<number, { carrier_name: string; tracking_number: string }>
  >({});
  const [stockDrafts, setStockDrafts] = useState<Record<number, string>>({});

  const [selectedCustomer, setSelectedCustomer] = useState<{
    customer: AdminCustomer;
    orders: Order[];
  } | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!user || user.role !== "admin") return;
    try {
      const [an, prods, ords, custs, attrs] = await Promise.all([
        getAdminAnalytics(),
        getAdminProducts(1, 50),
        getAdminOrders(),
        getAdminCustomers(),
        getAdminAttributes(),
      ]);
      setAnalytics(an);
      setProducts(prods.items);
      setOrders(ords);
      setCustomers(custs);
      setCategories(attrs.categories);
      setSizes(attrs.sizes);
      setColors(attrs.colors);

      const drafts: Record<number, { carrier_name: string; tracking_number: string }> =
        {};
      ords.forEach((o) => {
        drafts[o.id] = {
          carrier_name: o.carrier_name ?? "",
          tracking_number: o.tracking_number ?? "",
        };
      });
      setShippingDrafts(drafts);

      const sDrafts: Record<number, string> = {};
      an.low_stock_products.forEach((item) => {
        sDrafts[item.variant_id] = String(item.available_quantity);
      });
      setStockDrafts(sDrafts);

      if (attrs.categories[0]) {
        setNewProduct((prev) => ({
          ...prev,
          category_id: attrs.categories[0].id,
          size_id: attrs.sizes[0]?.id ?? 1,
          color_id: attrs.colors[0]?.id ?? 1,
        }));
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to load admin studio",
        "error",
      );
    }
  }, [user, showToast]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  if (!authLoading && (!user || user.role !== "admin")) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-serif text-4xl text-maroon">Admin Access Required</h1>
        <p className="mt-2 text-sm text-ink-muted">
          This portal is restricted to authorized Vivaah Couture administrators.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-full bg-maroon px-8 py-3 text-xs font-semibold uppercase tracking-widest text-ivory"
        >
          Sign In as Admin
        </Link>
      </div>
    );
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadAdminProductImage(file);
      setNewProduct((prev) => ({ ...prev, image_url: res.image_url }));
      showToast("Product image uploaded", "success");
    } catch {
      showToast("Image upload failed (JPG/PNG/WEBP under 5MB)", "error");
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAdminProduct({
        category_id: Number(newProduct.category_id),
        name: newProduct.name,
        sku: newProduct.sku,
        designer_name: newProduct.designer_name,
        occasion: newProduct.occasion,
        fabric: newProduct.fabric,
        embroidery_type: newProduct.embroidery_type,
        short_description: newProduct.short_description,
        description: newProduct.description,
        price: Number(newProduct.price),
        discount_price: newProduct.discount_price
          ? Number(newProduct.discount_price)
          : null,
        image_urls: newProduct.image_url ? [newProduct.image_url] : [],
        variants: [
          {
            size_id: Number(newProduct.size_id),
            color_id: Number(newProduct.color_id),
            quantity: Number(newProduct.quantity),
          },
        ],
      });
      showToast("Couture piece added to catalog", "success");
      setNewProduct((prev) => ({
        ...prev,
        name: "",
        sku: "",
        short_description: "",
        description: "",
        price: "",
        discount_price: "",
        image_url: "",
      }));
      await loadAdminData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not create product",
        "error",
      );
    }
  };

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      await updateAdminProduct(editingProduct.id, {
        name: editingProduct.name,
        price: Number(editingProduct.price),
        discount_price: editingProduct.discount_price
          ? Number(editingProduct.discount_price)
          : null,
        short_description: editingProduct.short_description,
        is_featured: editingProduct.is_featured,
        is_bestseller: editingProduct.is_bestseller,
      });
      showToast("Product updated", "success");
      setEditingProduct(null);
      await loadAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAdminCategory(newCategory);
      showToast("Category created", "success");
      setNewCategory({ name: "", slug: "", description: "" });
      await loadAdminData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not create category",
        "error",
      );
    }
  };

  const maxMonthlyRevenue = Math.max(
    1,
    ...(analytics?.monthly_sales.map((m) => Number(m.revenue)) ?? [1]),
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-champagne pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-dark">
          Protected Management Portal
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-maroon">
          Vivaah Couture Admin Studio
        </h1>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { id: "analytics", label: "Analytics", icon: BarChart3 },
          { id: "products", label: "Products & Inventory", icon: ShoppingBag },
          { id: "orders", label: "Orders & Shipping", icon: Package },
          { id: "customers", label: "Customers", icon: Users },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-wider ${
              tab === item.id
                ? "bg-maroon text-ivory"
                : "border border-champagne bg-ivory-warm text-ink"
            }`}
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === "analytics" && analytics && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: "Total Revenue", value: formatINR(analytics.total_revenue) },
              { label: "Total Orders", value: String(analytics.total_orders) },
              { label: "Active Products", value: String(analytics.total_products) },
              { label: "Customers", value: String(analytics.total_customers) },
              { label: "Pending Orders", value: String(analytics.pending_orders) },
              { label: "Completed Orders", value: String(analytics.completed_orders) },
              { label: "Low-Stock Variants", value: String(analytics.low_stock_count) },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-champagne bg-ivory-warm p-5"
              >
                <p className="text-xs uppercase tracking-wider text-ink-muted">
                  {kpi.label}
                </p>
                <p className="mt-2 font-serif text-3xl font-semibold text-maroon">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            <div className="rounded-2xl border border-champagne bg-ivory-warm p-6">
              <h2 className="font-serif text-2xl font-semibold text-maroon">
                Monthly Sales Trend
              </h2>
              {analytics.monthly_sales.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">
                  Sales bars appear automatically as customer orders are placed.
                </p>
              ) : (
                <div className="mt-6 space-y-3">
                  {analytics.monthly_sales.map((m) => (
                    <div key={m.month}>
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{m.month}</span>
                        <span>
                          {formatINR(m.revenue)} ({m.orders} orders)
                        </span>
                      </div>
                      <div className="mt-1 h-3 overflow-hidden rounded-full bg-champagne-light">
                        <div
                          style={{
                            width: `${Math.max(
                              8,
                              (Number(m.revenue) / maxMonthlyRevenue) * 100,
                            )}%`,
                          }}
                          className="h-full rounded-full bg-maroon"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-champagne bg-ivory-warm p-6">
              <h2 className="font-serif text-2xl font-semibold text-maroon">
                Category-Wise Sales
              </h2>
              {analytics.category_sales.length === 0 ? (
                <p className="mt-4 text-sm text-ink-muted">
                  No completed category sales recorded yet.
                </p>
              ) : (
                <ul className="mt-4 space-y-3 text-sm">
                  {analytics.category_sales.map((c) => (
                    <li
                      key={c.category}
                      className="flex items-center justify-between border-b border-champagne pb-2"
                    >
                      <span>
                        {c.category}{" "}
                        <span className="text-xs text-ink-muted">
                          ({c.units_sold} pcs)
                        </span>
                      </span>
                      <span className="font-semibold text-maroon">
                        {formatINR(c.revenue)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-champagne bg-ivory-warm p-6">
            <h2 className="font-serif text-2xl font-semibold text-maroon">
              Bestselling Products
            </h2>
            {analytics.bestselling_products.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">
                Bestseller rankings appear as orders are placed.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-champagne text-xs uppercase text-ink-muted">
                    <tr>
                      <th className="py-2">Product</th>
                      <th className="py-2">SKU</th>
                      <th className="py-2">Units Sold</th>
                      <th className="py-2">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-champagne">
                    {analytics.bestselling_products.map((bp) => (
                      <tr key={bp.product_id}>
                        <td className="py-2.5 font-medium text-ink">{bp.name}</td>
                        <td className="py-2.5 text-xs text-ink-muted">{bp.sku}</td>
                        <td className="py-2.5">{bp.units_sold}</td>
                        <td className="py-2.5 font-semibold text-maroon">
                          {formatINR(bp.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {analytics.low_stock_products.length > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6">
              <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-maroon">
                <AlertTriangle className="h-5 w-5 text-amber-700" />
                Low-Stock Inventory Alerts &amp; Quick Restock
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {analytics.low_stock_products.map((item) => (
                  <div
                    key={item.variant_id}
                    className="rounded-xl border border-amber-200 bg-white p-3 text-xs"
                  >
                    <p className="font-semibold text-ink">{item.product_name}</p>
                    <p className="text-ink-muted">
                      {item.color} / {item.size} • SKU: {item.sku}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        value={stockDrafts[item.variant_id] ?? String(item.available_quantity)}
                        onChange={(e) =>
                          setStockDrafts((prev) => ({
                            ...prev,
                            [item.variant_id]: e.target.value,
                          }))
                        }
                        className="w-20 rounded border border-champagne px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await updateAdminInventory(
                            item.variant_id,
                            Number(stockDrafts[item.variant_id] ?? item.available_quantity),
                          );
                          showToast("Inventory stock updated", "success");
                          await loadAdminData();
                        }}
                        className="rounded bg-maroon px-3 py-1 text-[11px] font-semibold text-ivory"
                      >
                        Restock
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "products" && (
        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <form
              onSubmit={handleCreateProduct}
              className="space-y-3 rounded-2xl border border-champagne bg-ivory-warm p-6"
            >
              <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-maroon">
                <Plus className="h-5 w-5" /> Add Couture Product
              </h2>
              <select
                value={newProduct.category_id}
                onChange={(e) =>
                  setNewProduct({ ...newProduct, category_id: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Product Name"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                className="w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="SKU (e.g. VC-BRL-099)"
                  value={newProduct.sku}
                  onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                  className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Designer"
                  value={newProduct.designer_name}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, designer_name: e.target.value })
                  }
                  className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Occasion"
                  value={newProduct.occasion}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, occasion: e.target.value })
                  }
                  className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Fabric"
                  value={newProduct.fabric}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, fabric: e.target.value })
                  }
                  className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
                />
              </div>
              <input
                required
                placeholder="Embroidery Type"
                value={newProduct.embroidery_type}
                onChange={(e) =>
                  setNewProduct({ ...newProduct, embroidery_type: e.target.value })
                }
                className="w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
              />
              <input
                required
                placeholder="Short Summary"
                value={newProduct.short_description}
                onChange={(e) =>
                  setNewProduct({ ...newProduct, short_description: e.target.value })
                }
                className="w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
              />
              <textarea
                required
                rows={2}
                placeholder="Full Craftsmanship Description"
                value={newProduct.description}
                onChange={(e) =>
                  setNewProduct({ ...newProduct, description: e.target.value })
                }
                className="w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="number"
                  placeholder="Price (INR)"
                  value={newProduct.price}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, price: e.target.value })
                  }
                  className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder="Discount Price"
                  value={newProduct.discount_price}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, discount_price: e.target.value })
                  }
                  className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={newProduct.size_id}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, size_id: Number(e.target.value) })
                  }
                  className="rounded-lg border border-champagne bg-ivory px-2 py-2 text-xs"
                >
                  {sizes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code}
                    </option>
                  ))}
                </select>
                <select
                  value={newProduct.color_id}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, color_id: Number(e.target.value) })
                  }
                  className="rounded-lg border border-champagne bg-ivory px-2 py-2 text-xs"
                >
                  {colors.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  value={newProduct.quantity}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, quantity: e.target.value })
                  }
                  placeholder="Stock"
                  className="rounded-lg border border-champagne bg-ivory px-2 py-2 text-xs"
                />
              </div>
              <div>
                <input
                  placeholder="Image URL (or upload file below)"
                  value={newProduct.image_url}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, image_url: e.target.value })
                  }
                  className="w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
                />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="mt-2 block w-full text-xs text-ink-muted"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-maroon py-3 text-xs font-semibold uppercase tracking-widest text-ivory"
              >
                Publish Product
              </button>
            </form>

            <form
              onSubmit={handleCreateCategory}
              className="space-y-3 rounded-2xl border border-champagne bg-ivory-warm p-6"
            >
              <h2 className="font-serif text-2xl font-semibold text-maroon">
                Manage Categories ({categories.length})
              </h2>
              <input
                required
                placeholder="Category Name"
                value={newCategory.name}
                onChange={(e) =>
                  setNewCategory({ ...newCategory, name: e.target.value })
                }
                className="w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
              />
              <input
                required
                placeholder="Slug (e.g. bridal-capes)"
                value={newCategory.slug}
                onChange={(e) =>
                  setNewCategory({ ...newCategory, slug: e.target.value })
                }
                className="w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-full border border-maroon py-2.5 text-xs font-semibold uppercase tracking-widest text-maroon"
              >
                Add Category
              </button>
            </form>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {editingProduct && (
              <form
                onSubmit={handleUpdateProduct}
                className="mb-4 space-y-3 rounded-2xl border-2 border-maroon bg-ivory p-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-xl font-semibold text-maroon">
                    Edit Product &amp; Pricing
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    aria-label="Cancel edit"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <input
                  required
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-champagne px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="number"
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, price: e.target.value })
                    }
                    placeholder="Price"
                    className="rounded-lg border border-champagne px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    value={editingProduct.discount_price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        discount_price: e.target.value,
                      })
                    }
                    placeholder="Discount Price"
                    className="rounded-lg border border-champagne px-3 py-2 text-xs"
                  />
                </div>
                <div className="flex gap-4 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={editingProduct.is_featured}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          is_featured: e.target.checked,
                        })
                      }
                    />
                    Featured
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={editingProduct.is_bestseller}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          is_bestseller: e.target.checked,
                        })
                      }
                    />
                    Bestseller
                  </label>
                </div>
                <button
                  type="submit"
                  className="rounded-full bg-maroon px-6 py-2 text-xs font-semibold uppercase tracking-widest text-ivory"
                >
                  Save Changes
                </button>
              </form>
            )}

            {products.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-champagne bg-ivory-warm p-4"
              >
                <div>
                  <p className="font-serif text-xl font-semibold text-maroon">
                    {p.name}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {p.category.name} • SKU: {p.sku} •{" "}
                    {formatINR(p.discount_price ?? p.price)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct({
                        id: p.id,
                        name: p.name,
                        price: String(p.price),
                        discount_price: p.discount_price
                          ? String(p.discount_price)
                          : "",
                        short_description: p.short_description,
                        is_featured: p.is_featured,
                        is_bestseller: p.is_bestseller,
                      })
                    }
                    aria-label="Edit product"
                    className="text-ink-muted hover:text-maroon"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteAdminProduct(p.id);
                      setProducts((prev) => prev.filter((item) => item.id !== p.id));
                      showToast("Product archived", "info");
                    }}
                    aria-label="Archive product"
                    className="text-ink-muted hover:text-maroon"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="mt-8 space-y-4">
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="space-y-3 rounded-2xl border border-champagne bg-ivory-warm p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-serif text-2xl font-semibold text-maroon">
                    {ord.order_number}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {formatDate(ord.created_at)} • {formatINR(ord.total_amount)} •
                    Payment: {ord.payment_status}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={ord.status}
                    onChange={async (e) => {
                      const updated = await updateAdminOrder(ord.id, {
                        status: e.target.value,
                      });
                      setOrders((prev) =>
                        prev.map((o) => (o.id === ord.id ? updated : o)),
                      );
                      showToast(`Order ${ord.order_number} updated`, "success");
                    }}
                    className="rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs font-medium"
                  >
                    {[
                      "pending",
                      "confirmed",
                      "tailored",
                      "shipped",
                      "delivered",
                      "cancelled",
                      "return_requested",
                      "refunded",
                    ].map((s) => (
                      <option key={s} value={s}>
                        {s.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                  {ord.status !== "refunded" && (
                    <button
                      type="button"
                      onClick={async () => {
                        const updated = await updateAdminOrder(ord.id, {
                          status: "refunded",
                          payment_status: "refunded",
                        });
                        setOrders((prev) =>
                          prev.map((o) => (o.id === ord.id ? updated : o)),
                        );
                        showToast("Order marked refunded & stock restored", "info");
                      }}
                      className="rounded-lg border border-maroon px-3 py-2 text-xs font-semibold text-maroon"
                    >
                      Refund
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-champagne pt-3 text-xs">
                <input
                  placeholder="Carrier (e.g. BlueDart Luxury)"
                  value={shippingDrafts[ord.id]?.carrier_name ?? ""}
                  onChange={(e) =>
                    setShippingDrafts((prev) => ({
                      ...prev,
                      [ord.id]: {
                        carrier_name: e.target.value,
                        tracking_number: prev[ord.id]?.tracking_number ?? "",
                      },
                    }))
                  }
                  className="rounded-lg border border-champagne bg-ivory px-3 py-1.5"
                />
                <input
                  placeholder="Tracking Number"
                  value={shippingDrafts[ord.id]?.tracking_number ?? ""}
                  onChange={(e) =>
                    setShippingDrafts((prev) => ({
                      ...prev,
                      [ord.id]: {
                        carrier_name: prev[ord.id]?.carrier_name ?? "",
                        tracking_number: e.target.value,
                      },
                    }))
                  }
                  className="rounded-lg border border-champagne bg-ivory px-3 py-1.5"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const draft = shippingDrafts[ord.id];
                    const updated = await updateAdminOrder(ord.id, {
                      carrier_name: draft?.carrier_name,
                      tracking_number: draft?.tracking_number,
                    });
                    setOrders((prev) =>
                      prev.map((o) => (o.id === ord.id ? updated : o)),
                    );
                    showToast("Shipping details saved", "success");
                  }}
                  className="rounded-lg bg-maroon px-4 py-1.5 font-semibold text-ivory"
                >
                  Save Shipping
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "customers" && (
        <div className="mt-8 space-y-6">
          <div className="overflow-x-auto rounded-2xl border border-champagne bg-ivory-warm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-champagne bg-champagne-light/50 text-xs uppercase tracking-wider text-maroon">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Orders</th>
                  <th className="px-5 py-3">Total Spent</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">History</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-champagne">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ink">{c.full_name}</p>
                      <p className="text-xs text-ink-muted">{c.email}</p>
                    </td>
                    <td className="px-5 py-4 text-xs uppercase">{c.role}</td>
                    <td className="px-5 py-4">{c.orders_count}</td>
                    <td className="px-5 py-4 font-semibold text-maroon">
                      {formatINR(c.total_spent)}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await updateAdminCustomerStatus(
                            c.id,
                            !c.is_active,
                          );
                          setCustomers((prev) =>
                            prev.map((x) => (x.id === c.id ? updated : x)),
                          );
                        }}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          c.is_active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {c.is_active ? "Active" : "Suspended"}
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={async () => {
                          const custOrders = await getAdminCustomerOrders(c.id);
                          setSelectedCustomer({ customer: c, orders: custOrders });
                        }}
                        className="text-xs font-semibold text-maroon underline"
                      >
                        View Orders
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedCustomer && (
            <div className="rounded-2xl border border-champagne bg-ivory-warm p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold text-maroon">
                  Order History — {selectedCustomer.customer.full_name}
                </h2>
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  aria-label="Close customer orders"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {selectedCustomer.orders.length === 0 ? (
                <p className="mt-3 text-sm text-ink-muted">No orders placed yet.</p>
              ) : (
                <ul className="mt-4 space-y-2 text-sm">
                  {selectedCustomer.orders.map((ord) => (
                    <li
                      key={ord.id}
                      className="flex justify-between rounded-xl border border-champagne bg-ivory px-4 py-3"
                    >
                      <span>
                        <strong>{ord.order_number}</strong> •{" "}
                        {formatDate(ord.created_at)} • {ord.status}
                      </span>
                      <span className="font-semibold text-maroon">
                        {formatINR(ord.total_amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
