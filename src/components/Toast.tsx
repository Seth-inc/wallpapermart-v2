"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  toast: (type: ToastType, message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TOAST_STYLES: Record<ToastType, { icon: ReactNode; classes: string }> = {
  success: {
    icon: <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />,
    classes: "bg-emerald-500/15 border-emerald-500/30 text-emerald-100",
  },
  error: {
    icon: <XCircle size={16} className="text-red-400 shrink-0" />,
    classes: "bg-red-500/15 border-red-500/30 text-red-100",
  },
  info: {
    icon: <Info size={16} className="text-neon-blue shrink-0" />,
    classes: "bg-neon-blue/15 border-neon-blue/30 text-slate-100",
  },
};

const AUTO_DISMISS_MS = 4000;

/**
 * ToastProvider — lightweight toast notifications.
 *
 * Mounted once in the root layout. Use `useToast()` to push a notification:
 *   const { toast } = useToast();
 *   toast("success", "Wallpaper uploaded");
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (type: ToastType, message: string) => {
      const id = ++idRef.current;
      setToasts((prev) => [...prev.slice(-4), { id, type, message }]);
      window.setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[200] flex flex-col gap-2 items-end max-w-sm pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const style = TOAST_STYLES[t.type];
          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-medium shadow-2xl shadow-black/50 border backdrop-blur-xl animate-fade-in-up ${style.classes}`}
            >
              {style.icon}
              <span className="min-w-0">{t.message}</span>
              <button
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="ml-1 shrink-0 p-0.5 rounded hover:bg-white/10 transition"
              >
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

/** Access the toast function. Must be used within <ToastProvider>. */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
