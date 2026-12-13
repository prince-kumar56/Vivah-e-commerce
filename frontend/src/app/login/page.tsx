"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { useAuth } from "@/hooks/AuthContext";
import { useToast } from "@/hooks/ToastContext";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.full_name}`, "success");
      router.push(user.role === "admin" ? "/admin" : "/account");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Invalid email or password",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-champagne bg-ivory-warm p-8 shadow-sm">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.25em] text-gold-dark">
          Member Concierge
        </p>
        <h1 className="mt-2 text-center font-serif text-4xl font-semibold text-maroon">
          Sign In
        </h1>
        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-lg border border-champagne bg-ivory px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-maroon underline underline-offset-2"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-lg border border-champagne bg-ivory px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-maroon py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-maroon-deep disabled:opacity-50"
          >
            {submitting ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-muted">
          New to Vivaah Couture?{" "}
          <Link
            href="/register"
            className="font-semibold text-maroon underline underline-offset-4"
          >
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}
