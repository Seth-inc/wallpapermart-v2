"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/components/AuthProvider";
import { UserPlus, Mail, Lock, User, AlertCircle, Loader2, Eye, EyeOff, Check } from "lucide-react";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { register } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await register({
      email: email.trim(),
      username: username.trim(),
      password,
      displayName: displayName.trim() || undefined,
    });

    if (result.success) {
      router.push("/");
      router.refresh();
    } else {
      setError(result.error || "Registration failed");
    }
    setLoading(false);
  };

  const passwordStrength = password.length >= 12 ? "strong" : password.length >= 8 ? "medium" : "weak";

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-neon-purple/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-neon-blue/10 rounded-full blur-[150px]" />
      </div>

      <Navbar />
      <div className="pt-24 flex items-center justify-center px-4 min-h-[90vh] relative z-10 pb-12">
        <div className="w-full max-w-md">
          <div className="glass-strong rounded-3xl p-8 sm:p-10 neon-glow">
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-neon-purple via-neon-pink to-neon-blue flex items-center justify-center mx-auto mb-5 shadow-lg shadow-neon-purple/20">
                <UserPlus size={28} className="text-white" />
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">Join WallpaperMart</h1>
              <p className="text-sm text-slate-400">Create your free account</p>
            </div>

            {error && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 mb-6 animate-fade-in-up">
                <AlertCircle size={18} className="text-red-400 shrink-0" />
                <span className="text-sm text-red-400">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block font-medium">Email</label>
                <div className="relative group">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-neon-blue transition-colors" />
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-12 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 focus:ring-2 focus:ring-neon-blue/20 transition-all" placeholder="you@email.com" required />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block font-medium">Username</label>
                  <div className="relative group">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-sm">@</span>
                    <input type="text" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} className="w-full pl-10 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition-all" placeholder="johndoe" required />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block font-medium">Display Name</label>
                  <div className="relative group">
                    <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-neon-blue transition-colors" />
                    <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full pl-12 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition-all" placeholder="John" />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block font-medium">Password</label>
                <div className="relative group">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-neon-blue transition-colors" />
                  <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-12 pr-12 py-3.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition-all" placeholder="••••••••" required minLength={12} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {password && (
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden">
                      <div className={`h-full transition-all ${passwordStrength === "strong" ? "w-full bg-green-500" : passwordStrength === "medium" ? "w-2/3 bg-yellow-500" : "w-1/3 bg-red-500"}`} />
                    </div>
                    <span className={`text-[10px] ${passwordStrength === "strong" ? "text-green-400" : passwordStrength === "medium" ? "text-yellow-400" : "text-red-400"}`}>
                      {passwordStrength === "strong" ? "Strong" : passwordStrength === "medium" ? "Medium" : "Weak"}
                    </span>
                  </div>
                )}
              </div>

              <button type="submit" disabled={loading} className="w-full btn-primary py-4 rounded-xl text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2 text-base">
                {loading ? (<><Loader2 size={18} className="animate-spin" /> Creating...</>) : (<>Create Account <Check size={18} /></>)}
              </button>
            </form>

            <p className="text-center text-sm text-slate-400 mt-8">
              Already have an account?{" "}
              <Link href="/login" className="text-neon-blue hover:text-neon-blue/80 font-medium transition">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
