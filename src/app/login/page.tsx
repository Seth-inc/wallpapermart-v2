"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/components/AuthProvider";
import { LogIn, Mail, Lock, AlertCircle, Loader2, Eye, EyeOff, Sparkles } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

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

  const fillDemoCredentials = () => {
    setEmail("admin@wallpapermart.com");
    setPassword("admin123");
    setError("");
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-neon-blue/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-neon-purple/10 rounded-full blur-[150px]" />
      </div>

      <Navbar />
      <div className="pt-24 flex items-center justify-center px-4 min-h-[90vh] relative z-10">
        <div className="w-full max-w-md">
          <div className="glass-strong rounded-3xl p-8 sm:p-10 neon-glow">
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-neon-blue via-neon-purple to-neon-pink flex items-center justify-center mx-auto mb-5 shadow-lg shadow-neon-purple/20">
                <LogIn size={28} className="text-white" />
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">Welcome Back</h1>
              <p className="text-sm text-slate-400">Sign in to your WallpaperMart account</p>
            </div>

            {error && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 mb-6 animate-fade-in-up">
                <AlertCircle size={18} className="text-red-400 shrink-0" />
                <span className="text-sm text-red-400">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block font-medium">Email Address</label>
                <div className="relative group">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-neon-blue transition-colors" />
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-12 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 focus:ring-2 focus:ring-neon-blue/20 focus:bg-white/8 transition-all" placeholder="you@email.com" required autoComplete="email" />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block font-medium">Password</label>
                <div className="relative group">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-neon-blue transition-colors" />
                  <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-12 pr-12 py-3.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 focus:ring-2 focus:ring-neon-blue/20 focus:bg-white/8 transition-all" placeholder="••••••••" required autoComplete="current-password" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="w-full btn-primary py-4 rounded-xl text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base">
                {loading ? (<><Loader2 size={18} className="animate-spin" /> Signing in...</>) : "Sign In"}
              </button>
            </form>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10" /></div>
              <div className="relative flex justify-center text-xs"><span className="px-4 bg-dark-900 text-slate-500">or</span></div>
            </div>

            <p className="text-center text-sm text-slate-400">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="text-neon-blue hover:text-neon-blue/80 font-medium transition">Create one free</Link>
            </p>

            <button type="button" onClick={fillDemoCredentials} className="mt-6 w-full p-4 rounded-xl bg-gradient-to-r from-neon-purple/10 to-neon-blue/10 border border-neon-purple/20 hover:border-neon-purple/40 transition-all">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Sparkles size={14} className="text-neon-purple" />
                <span className="text-xs font-medium text-neon-purple">Demo Admin Access</span>
              </div>
              <p className="text-[11px] text-slate-400">
                <span className="text-slate-300">admin@wallpapermart.com</span> / <span className="text-slate-300">admin123</span>
              </p>
              <p className="text-[10px] text-slate-500 mt-1">Click to auto-fill, then press Sign In</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
