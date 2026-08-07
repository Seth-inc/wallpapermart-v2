"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/components/AuthProvider";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { UserPlus, Mail, Lock, User, AlertCircle, Loader2, Eye, EyeOff, Check } from "lucide-react";

const labelClass = "text-[11px] font-mono uppercase tracking-[0.16em] text-fg-muted mb-1.5 block";
const inputClass =
  "w-full pl-12 pr-4 py-3.5 bg-raised border border-line-strong rounded-card text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:border-accent/50 transition-all";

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
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-accent/[0.07] rounded-full blur-[150px]" />
        <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-accent/[0.07] rounded-full blur-[150px]" />
      </div>

      <Navbar />
      <div className="pt-24 flex items-center justify-center px-4 min-h-[90vh] relative z-10 pb-12">
        <div className="w-full max-w-md">
          <div className="glass-strong rounded-panel p-8 sm:p-10">
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-card bg-gradient-to-br from-accent/15 to-accent-dim/10 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-black/30">
                <UserPlus size={28} className="text-accent" />
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-fg mb-2">Join WallpaperMart</h1>
              <p className="text-sm text-fg-secondary">Create your free account</p>
            </div>

            {error && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-card bg-danger/10 border border-danger/25 mb-6 animate-fade-in-up">
                <AlertCircle size={18} className="text-danger shrink-0" />
                <span className="text-sm text-danger">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className={labelClass}>Email</label>
                <div className="relative group">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted group-focus-within:text-accent transition-colors" />
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="you@email.com" required />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Username</label>
                  <div className="relative group">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted text-sm">@</span>
                    <input type="text" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} className={`${inputClass} pl-10`} placeholder="johndoe" required />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Display Name</label>
                  <div className="relative group">
                    <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted group-focus-within:text-accent transition-colors" />
                    <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputClass} placeholder="John" />
                  </div>
                </div>
              </div>

              <div>
                <label className={labelClass}>Password</label>
                <div className="relative group">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted group-focus-within:text-accent transition-colors" />
                  <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} pr-12`} placeholder="••••••••" required minLength={12} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg transition-colors">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {password && (
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex-1 h-1 rounded-full bg-raised overflow-hidden">
                      <div className={`h-full transition-all ${passwordStrength === "strong" ? "w-full bg-success" : passwordStrength === "medium" ? "w-2/3 bg-warning" : "w-1/3 bg-danger"}`} />
                    </div>
                    <span className={`text-[10px] ${passwordStrength === "strong" ? "text-success" : passwordStrength === "medium" ? "text-warning" : "text-danger"}`}>
                      {passwordStrength === "strong" ? "Strong" : passwordStrength === "medium" ? "Medium" : "Weak"}
                    </span>
                  </div>
                )}
              </div>

              <button type="submit" disabled={loading} className="w-full btn-primary py-4 rounded-full text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2 text-base">
                {loading ? (<><Loader2 size={18} className="animate-spin" /> Creating...</>) : (<>Create Account <Check size={18} /></>)}
              </button>
            </form>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-line-strong" /></div>
              <div className="relative flex justify-center text-xs"><span className="px-4 bg-bg text-fg-muted">or</span></div>
            </div>

            <GoogleSignInButton>Sign up with Google</GoogleSignInButton>

            <p className="text-center text-sm text-fg-secondary mt-8">
              Already have an account?{" "}
              <Link href="/login" className="text-accent hover:text-accent-strong font-medium transition">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
