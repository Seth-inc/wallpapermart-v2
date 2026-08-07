/**
 * Tiny class-name joiner. Filters falsy values and joins with spaces —
 * the project's only styling helper (no tailwind-merge dependency).
 */
export function cn(...classes: Array<string | number | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/** 1234 → "1.2K", 1200000 → "1.2M" — used across cards and stats. */
export function formatNumber(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  return n.toString();
}
