"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import { Loader2, MailCheck, MailX } from "lucide-react";

type VerifyState = "loading" | "success" | "invalid";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [state, setState] = useState<VerifyState>("loading");

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!token) {
        setState("invalid");
        return;
      }
      try {
        const res = await fetch(`/api/auth/verify?token=${encodeURIComponent(token)}`);
        if (!cancelled) setState(res.ok ? "success" : "invalid");
      } catch {
        if (!cancelled) setState("invalid");
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [token]);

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
            {state === "loading" && (
              <>
                <div className="w-16 h-16 rounded-card bg-surface border border-line flex items-center justify-center mx-auto mb-5">
                  <Loader2 size={28} className="text-accent animate-spin" />
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-fg mb-2">Verifying your email</h1>
                <p className="text-sm text-fg-secondary">Please wait a moment…</p>
              </>
            )}

            {state === "success" && (
              <>
                <div className="w-16 h-16 rounded-card bg-success/15 flex items-center justify-center mx-auto mb-5">
                  <MailCheck size={28} className="text-success" />
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-fg mb-2">Email verified</h1>
                <p className="text-sm text-fg-secondary mb-8">
                  Your address is confirmed. You can now sign in and manage your account.
                </p>
                <div className="flex flex-col gap-3">
                  <Link href="/login" className="btn-primary px-6 py-3 rounded-full text-white font-medium">
                    Go to login
                  </Link>
                  <Link href="/" className="rounded-full bg-raised border border-line-strong text-fg-secondary hover:bg-overlay transition-colors px-6 py-3 text-sm font-medium">
                    Back to home
                  </Link>
                </div>
              </>
            )}

            {state === "invalid" && (
              <>
                <div className="w-16 h-16 rounded-card bg-danger/15 flex items-center justify-center mx-auto mb-5">
                  <MailX size={28} className="text-danger" />
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-fg mb-2">Link invalid or expired</h1>
                <p className="text-sm text-fg-secondary mb-8">
                  This verification link is invalid or has expired. Verification links last 24 hours.
                  Sign in to request a fresh link.
                </p>
                <div className="flex flex-col gap-3">
                  <Link href="/login" className="btn-primary px-6 py-3 rounded-full text-white font-medium">
                    Sign in to resend
                  </Link>
                  <Link href="/" className="rounded-full bg-raised border border-line-strong text-fg-secondary hover:bg-overlay transition-colors px-6 py-3 text-sm font-medium">
                    Back to home
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailContent />
    </Suspense>
  );
}
