import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SpinnerProps {
  className?: string;
  size?: number;
}

/** Loading indicator — the shared spinner. */
export function Spinner({ className, size = 24 }: SpinnerProps) {
  return <Loader2 size={size} className={cn("animate-spin text-fg-muted", className)} aria-hidden />;
}
