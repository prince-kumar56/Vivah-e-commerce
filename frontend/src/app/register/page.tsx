"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { useAuth } from "@/hooks/AuthContext";
import { useToast } from "@/hooks/ToastContext";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register({ full_name: fullName, email, phone, password });
      showToast("Welcome to Vivaah Couture", "success");
      router.push("/account");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not create account",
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
          Bridal Atelier Membership
        </p>
        <h1 className="mt-2 text-center font-serif text-4xl font-semibold text-maroon">
          Create Account
        </h1>
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ananya Sharma"
              className="mt-1.5 w-full rounded-lg border border-champagne bg-ivory px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ananya@example.com"
              className="mt-1.5 w-full rounded-lg border border-champagne bg-ivory px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink">
              Phone (Optional)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98112 23344"
              className="mt-1.5 w-full rounded-lg border border-champagne bg-ivory px-4 py-2.5 text-sm focus:border-maroon focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink">
              Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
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
            {submitting ? "Creating Account..." : "Register"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-muted">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-maroon underline underline-offset-4"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
