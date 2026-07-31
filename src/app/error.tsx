"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

/**
 * Root error boundary. Shown when any page/route throws during render.
 * `reset()` re-renders the failed segment without a full reload.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Report to console; production reporting is handled by instrumentation.
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-dark-950 flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-red-500/10 flex items-center justify-center mb-6">
          <AlertTriangle size={32} className="text-red-400" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Something went wrong</h1>
        <p className="text-slate-400 text-sm mb-6">
          An unexpected error occurred while loading this page.
          {error.digest ? (
            <span className="block text-[11px] text-slate-600 mt-2">Reference: {error.digest}</span>
          ) : null}
        </p>
        <button
          onClick={reset}
          className="btn-primary px-6 py-3 rounded-xl text-white text-sm font-medium"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
