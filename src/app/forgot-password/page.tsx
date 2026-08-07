"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { Mail, AlertCircle, Loader2, MailCheck } from "lucide-react";

const labelClass = "text-[11px] font-mono uppercase tracking-[0.16em] text-fg-muted mb-1.5 block";
const inputClass =
  "w-full pl-12 pr-4 py-3.5 bg-raised border border-line-strong rounded-card text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/20 transition-all";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      // The endpoint always returns the same outcome regardless of whether the
      // account exists (anti-enumeration), so any 2xx is treated as success.
      if (res.ok) {
        setSent(true);
      } else {
        const data = await res.json().catch(() => null);
        setError(data?.error || "Something went wrong. Please try again.");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent/[0.07] rounded-full blur-[150px]" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/[0.07] rounded-full blur-[150px]" />
      </div>

      <Navbar />
      <div className="pt-24 flex items-center justify-center px-4 min-h-[90vh] relative z-10">
        <div className="w-full max-w-md">
          <div className="glass-strong rounded-panel p-8 sm:p-10">
            {sent ? (
              <div className="text-center">
                <div className="w-16 h-16 rounded-card bg-success/15 flex items-center justify-center mx-auto mb-5">
                  <MailCheck size={28} className="text-success" />
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-fg mb-2">Check your email</h1>
                <p className="text-sm text-fg-secondary mb-8">
                  If an account exists for <span className="text-fg">{email.trim()}</span>, a password
                  reset link is on its way. The link expires in 1 hour.
                </p>
                <div className="flex flex-col gap-3">
                  <Link href="/login" className="btn-primary px-6 py-3 rounded-full text-white font-medium text-center">
                    Back to login
                  </Link>
                  <Link href="/" className="rounded-full bg-raised border border-line-strong text-fg-secondary hover:bg-overlay transition-colors px-6 py-3 text-sm font-medium text-center">
                    Back to home
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="text-center mb-8">
                  <div className="w-16 h-16 rounded-card bg-gradient-to-br from-accent/15 to-accent-dim/10 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-black/30">
                    <Mail size={28} className="text-accent" />
                  </div>
                  <h1 className="text-3xl font-semibold tracking-tight text-fg mb-2">Forgot your password?</h1>
                  <p className="text-sm text-fg-secondary">
                    Enter your account email and we&apos;ll send you a reset link.
                  </p>
                </div>

                {error && (
                  <div className="flex items-center gap-3 px-4 py-3 rounded-card bg-danger/10 border border-danger/25 mb-6 animate-fade-in-up">
                    <AlertCircle size={18} className="text-danger shrink-0" />
                    <span className="text-sm text-danger">{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className={labelClass}>Email Address</label>
                    <div className="relative group">
                      <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted group-focus-within:text-accent transition-colors" />
                      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="you@email.com" required autoComplete="email" />
                    </div>
                  </div>

                  <button type="submit" disabled={loading} className="w-full btn-primary py-4 rounded-full text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base">
                    {loading ? (<><Loader2 size={18} className="animate-spin" /> Sending...</>) : "Send reset link"}
                  </button>
                </form>

                <p className="text-center text-sm text-fg-secondary mt-6">
                  Remembered it?{" "}
                  <Link href="/login" className="text-accent hover:text-accent-strong font-medium transition">Back to login</Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
