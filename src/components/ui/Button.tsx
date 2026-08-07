"use client";

import Link from "next/link";
import { forwardRef, type ButtonHTMLAttributes, type AnchorHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-fg text-[#0a0a0b] hover:bg-white hover:shadow-raise active:scale-[0.99]",
  secondary: "bg-white/5 text-fg border border-line-strong hover:bg-white/10 active:scale-[0.99]",
  ghost: "bg-transparent text-fg-secondary hover:text-fg hover:bg-white/5 active:scale-[0.99]",
  destructive: "bg-danger/15 text-danger border border-danger/25 hover:bg-danger/25 active:scale-[0.99]",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-3.5 text-xs gap-1.5",
  md: "h-10 px-5 text-sm gap-2",
  lg: "h-12 px-7 text-[15px] gap-2",
  icon: "h-10 w-10",
};

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  className?: string;
  children?: ReactNode;
}

type ButtonAsButton = BaseProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type ButtonAsLink = BaseProps & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

/** @see https://ui.shadcn.com/docs/components/button for the API (simplified). */
export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonAsButton | ButtonAsLink>(
  function Button({ variant = "primary", size = "md", loading, className, children, href, ...props }, ref) {
    const classes = cn(
      "inline-flex items-center justify-center rounded-full font-medium whitespace-nowrap select-none",
      "transition-all duration-200 ease-standard disabled:opacity-40 disabled:pointer-events-none",
      VARIANTS[variant],
      SIZES[size],
      className,
    );

    if (href) {
      const anchorProps = props as AnchorHTMLAttributes<HTMLAnchorElement>;
      return (
        <Link ref={ref as React.Ref<HTMLAnchorElement>} href={href} className={classes} {...anchorProps}>
          {children}
        </Link>
      );
    }

    const buttonProps = props as ButtonHTMLAttributes<HTMLButtonElement>;
    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        type={buttonProps.type ?? "button"}
        className={classes}
        disabled={loading || buttonProps.disabled}
        {...buttonProps}
      >
        {loading && <Loader2 size={size === "sm" ? 13 : 16} className="animate-spin" />}
        {children}
      </button>
    );
  },
);
