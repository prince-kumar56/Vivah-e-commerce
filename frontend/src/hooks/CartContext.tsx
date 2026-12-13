"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useAuth } from "@/hooks/AuthContext";
import { useToast } from "@/hooks/ToastContext";
import {
  addToCart,
  applyCartCoupon,
  getCart,
  listWishlist,
  removeCartCoupon,
  removeCartItem,
  toggleWishlistItem,
  updateCartItem,
} from "@/services/cart";
import type { Cart, CustomMeasurementInput } from "@/types";

interface CartContextValue {
  cart: Cart | null;
  loading: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  wishlistIds: Set<number>;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addItem: (payload: {
    variant_id: number;
    quantity?: number;
    custom_measurement_id?: number | null;
    custom_measurement?: CustomMeasurementInput | null;
  }) => Promise<void>;
  updateItem: (
    itemId: number,
    payload: { quantity?: number; variant_id?: number },
  ) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
  toggleWishlist: (productId: number) => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());

  const refreshCart = useCallback(async () => {
    try {
      const data = await getCart();
      setCart(data);
    } catch {
      // Backend may be offline during static preview
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    if (!user) {
      setWishlistIds(new Set());
      return;
    }
    try {
      const items = await listWishlist();
      setWishlistIds(new Set(items.map((item) => item.product.id)));
    } catch {
      setWishlistIds(new Set());
    }
  }, [user]);

  useEffect(() => {
    void refreshCart();
  }, [refreshCart, user]);

  useEffect(() => {
    void refreshWishlist();
  }, [refreshWishlist]);

  const addItem = useCallback(
    async (payload: {
      variant_id: number;
      quantity?: number;
      custom_measurement_id?: number | null;
      custom_measurement?: CustomMeasurementInput | null;
    }) => {
      setLoading(true);
      try {
        const updated = await addToCart(payload);
        setCart(updated);
        setDrawerOpen(true);
        showToast("Added to your Vivaah Couture bag", "success");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Could not add item to bag",
          "error",
        );
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [showToast],
  );

  const updateItem = useCallback(
    async (
      itemId: number,
      payload: { quantity?: number; variant_id?: number },
    ) => {
      setLoading(true);
      try {
        const updated = await updateCartItem(itemId, payload);
        setCart(updated);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to update bag item",
          "error",
        );
      } finally {
        setLoading(false);
      }
    },
    [showToast],
  );

  const removeItem = useCallback(
    async (itemId: number) => {
      setLoading(true);
      try {
        const updated = await removeCartItem(itemId);
        setCart(updated);
        showToast("Item removed from bag", "info");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to remove item",
          "error",
        );
      } finally {
        setLoading(false);
      }
    },
    [showToast],
  );

  const applyCoupon = useCallback(
    async (code: string) => {
      setLoading(true);
      try {
        const updated = await applyCartCoupon(code);
        setCart(updated);
        showToast(`Coupon ${code.toUpperCase()} applied`, "success");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Invalid coupon code",
          "error",
        );
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [showToast],
  );

  const removeCoupon = useCallback(async () => {
    setLoading(true);
    try {
      const updated = await removeCartCoupon();
      setCart(updated);
      showToast("Coupon removed", "info");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      if (!user) {
        showToast("Please sign in to save pieces to your wishlist", "info");
        return;
      }
      try {
        const res = await toggleWishlistItem(productId);
        setWishlistIds((prev) => {
          const next = new Set(prev);
          if (res.wishlisted) next.add(productId);
          else next.delete(productId);
          return next;
        });
        showToast(
          res.wishlisted ? "Saved to your wishlist" : "Removed from wishlist",
          "success",
        );
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Wishlist update failed",
          "error",
        );
      }
    },
    [user, showToast],
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        drawerOpen,
        setDrawerOpen,
        wishlistIds,
        refreshCart,
        refreshWishlist,
        addItem,
        updateItem,
        removeItem,
        applyCoupon,
        removeCoupon,
        toggleWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
