"use client";

import Link from "next/link";
import React, { useState } from "react";
import { useToast } from "@/hooks/ToastContext";
import { forgotPassword } from "@/services/auth";

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await forgotPassword(email);
      showToast(res.message, "success");
      if (res.reset_token) {
        setResetToken(res.reset_token);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not process request",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-champagne bg-ivory-warm p-8">
        <h1 className="text-center font-serif text-3xl font-semibold text-maroon">
          Reset Your Password
        </h1>
        <p className="mt-2 text-center text-xs text-ink-muted">
          Enter your registered email to receive a password reset token.
        </p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-champagne bg-ivory px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-maroon py-3 text-xs font-semibold uppercase tracking-widest text-ivory"
          >
            {submitting ? "Generating..." : "Request Reset"}
          </button>
        </form>

        {resetToken && (
          <div className="mt-6 rounded-xl border border-gold bg-ivory p-4 text-xs">
            <p className="font-semibold text-maroon">
              Development Reset Token Generated:
            </p>
            <p className="mt-1 break-all font-mono text-[11px] text-ink-muted">
              {resetToken}
            </p>
            <Link
              href={`/reset-password?token=${encodeURIComponent(resetToken)}`}
              className="mt-3 inline-block font-semibold text-maroon underline"
            >
              Proceed to Reset Password →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
