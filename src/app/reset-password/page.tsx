"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import { Lock, AlertCircle, Loader2, Eye, EyeOff, KeyRound, CheckCircle2 } from "lucide-react";

const labelClass = "text-[11px] font-mono uppercase tracking-[0.16em] text-fg-muted mb-1.5 block";
const inputClass =
  "w-full pl-12 pr-12 py-3.5 bg-raised border border-line-strong rounded-card text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/20 transition-all";

const MIN_PASSWORD_LENGTH = 12;

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setDone(true);
      } else {
        setError(data?.error || "Could not reset your password. Please try again.");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setLoading(false);
  };

  if (!token) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="fixed inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent/[0.07] rounded-full blur-[150px]" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/[0.07] rounded-full blur-[150px]" />
        </div>
        <Navbar />
        <div className="pt-24 flex items-center justify-center px-4 min-h-[90vh] relative z-10">
          <div className="w-full max-w-md">
            <div className="glass-strong rounded-panel p-8 sm:p-10 text-center">
              <div className="w-16 h-16 rounded-card bg-danger/15 flex items-center justify-center mx-auto mb-5">
                <AlertCircle size={28} className="text-danger" />
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-fg mb-2">Missing reset link</h1>
              <p className="text-sm text-fg-secondary mb-8">
                This page needs a reset token from your email. Request a fresh link to continue.
              </p>
              <div className="flex flex-col gap-3">
                <Link href="/forgot-password" className="btn-primary px-6 py-3 rounded-full text-white font-medium text-center">
                  Request a new link
                </Link>
                <Link href="/" className="rounded-full bg-raised border border-line-strong text-fg-secondary hover:bg-overlay transition-colors px-6 py-3 text-sm font-medium text-center">
                  Back to home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
            {done ? (
              <div className="text-center">
                <div className="w-16 h-16 rounded-card bg-success/15 flex items-center justify-center mx-auto mb-5">
                  <CheckCircle2 size={28} className="text-success" />
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-fg mb-2">Password updated</h1>
                <p className="text-sm text-fg-secondary mb-8">
                  Your password has been changed. You can now sign in with your new password.
                </p>
                <div className="flex flex-col gap-3">
                  <Link href="/login" className="btn-primary px-6 py-3 rounded-full text-white font-medium text-center">
                    Go to login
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
                    <KeyRound size={28} className="text-accent" />
                  </div>
                  <h1 className="text-3xl font-semibold tracking-tight text-fg mb-2">Choose a new password</h1>
                  <p className="text-sm text-fg-secondary">
                    Your new password must be at least {MIN_PASSWORD_LENGTH} characters.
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
                    <label className={labelClass}>New Password</label>
                    <div className="relative group">
                      <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted group-focus-within:text-accent transition-colors" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={inputClass}
                        placeholder="••••••••••••"
                        required
                        minLength={MIN_PASSWORD_LENGTH}
                        autoComplete="new-password"
                      />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg transition-colors">
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Confirm Password</label>
                    <div className="relative group">
                      <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted group-focus-within:text-accent transition-colors" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        className={inputClass}
                        placeholder="••••••••••••"
                        required
                        minLength={MIN_PASSWORD_LENGTH}
                        autoComplete="new-password"
                      />
                    </div>
                  </div>

                  <button type="submit" disabled={loading} className="w-full btn-primary py-4 rounded-full text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base">
                    {loading ? (<><Loader2 size={18} className="animate-spin" /> Updating...</>) : "Update password"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordContent />
    </Suspense>
  );
}
