"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/components/AuthProvider";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { LogIn, Mail, Lock, AlertCircle, Loader2, Eye, EyeOff, CheckCircle2 } from "lucide-react";

const labelClass = "text-[11px] font-mono uppercase tracking-[0.16em] text-fg-muted mb-1.5 block";
const inputClass =
  "w-full pl-12 pr-4 py-3.5 bg-raised border border-line-strong rounded-card text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/20 transition-all";

function LoginContent() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

  // OAuth/verification results arrive as query params (e.g. `?error=oauth`,
  // `?verified=1`). Reading them from `useSearchParams` keeps the banner
  // reactive when the OAuth flow redirects back to an already-mounted page.
  const searchParams = useSearchParams();
  const notice: { type: "error" | "success"; message: string } | null =
    searchParams.get("error") === "oauth" || searchParams.get("error") === "google"
      ? {
          type: "error",
          message: "Google sign-in didn't complete. Please try again or use your password.",
        }
      : searchParams.get("verified") === "1"
        ? { type: "success", message: "Your email has been verified. You can now sign in." }
        : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await login(email.trim(), password);

    if (result.success) {
      router.push("/");
      router.refresh();
    } else {
      setError(result.error || "Login failed");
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
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-card bg-gradient-to-br from-accent/15 to-accent-dim/10 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-black/30">
                <LogIn size={28} className="text-accent" />
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-fg mb-2">Welcome Back</h1>
              <p className="text-sm text-fg-secondary">Sign in to your WallpaperMart account</p>
            </div>

            {notice?.type === "success" && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-card bg-success/10 border border-success/25 mb-6 animate-fade-in-up">
                <CheckCircle2 size={18} className="text-success shrink-0" />
                <span className="text-sm text-success">{notice.message}</span>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-card bg-danger/10 border border-danger/25 mb-6 animate-fade-in-up">
                <AlertCircle size={18} className="text-danger shrink-0" />
                <span className="text-sm text-danger">{error}</span>
              </div>
            )}

            {notice?.type === "error" && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-card bg-danger/10 border border-danger/25 mb-6 animate-fade-in-up">
                <AlertCircle size={18} className="text-danger shrink-0" />
                <span className="text-sm text-danger">{notice.message}</span>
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

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-[0.16em] text-fg-muted block">Password</label>
                  <Link href="/forgot-password" className="text-[12px] text-accent hover:text-accent-strong font-medium transition">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative group">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted group-focus-within:text-accent transition-colors" />
                  <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} pr-12`} placeholder="••••••••" required autoComplete="current-password" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg transition-colors">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="w-full btn-primary py-4 rounded-full text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base">
                {loading ? (<><Loader2 size={18} className="animate-spin" /> Signing in...</>) : "Sign In"}
              </button>
            </form>

            <div className="mt-6">
              <GoogleSignInButton />
            </div>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-line-strong" /></div>
              <div className="relative flex justify-center text-xs"><span className="px-4 bg-bg text-fg-muted">or</span></div>
            </div>

            <p className="text-center text-sm text-fg-secondary">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="text-accent hover:text-accent-strong font-medium transition">Create one free</Link>
            </p>

          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
