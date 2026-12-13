"use client";

import React from "react";
import { AuthProvider } from "@/hooks/AuthContext";
import { CartProvider } from "@/hooks/CartContext";
import { ToastProvider } from "@/hooks/ToastContext";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>{children}</CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
