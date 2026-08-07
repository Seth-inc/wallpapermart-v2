import type { NextConfig } from "next";

/**
 * Content-Security-Policy for production.
 * `style-src 'unsafe-inline'` is required by Tailwind + inline style attrs;
 * `script-src 'unsafe-inline'` is a documented tradeoff (nonce-based CSP
 * deferred — see docs/OPERATIONS.md). Only applied when NODE_ENV=production
 * so dev HMR keeps working.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https: wss:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const remotePatterns: { protocol: "https"; hostname: string }[] = [
  { protocol: "https", hostname: "images.pexels.com" },
  { protocol: "https", hostname: "*.pexels.com" },
];

// Allow the R2 / CDN base URL hostname (e.g. cdn.wallpapermart.com) so
// next/image can optimize cloud-hosted wallpapers. Falls back to *.r2.dev.
const r2BaseUrl = process.env.R2_PUBLIC_BASE_URL;
if (r2BaseUrl) {
  try {
    const hostname = new URL(r2BaseUrl).hostname;
    if (hostname) remotePatterns.push({ protocol: "https", hostname });
  } catch {
    // Invalid R2_PUBLIC_BASE_URL — config validation reports it.
  }
}
remotePatterns.push({ protocol: "https", hostname: "*.r2.dev" });

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns,
  },
  async headers() {
    return [
      // Uploaded files are content-addressed (UUID filenames) — safe to cache immutably.
      {
        source: "/uploads/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      // Frequently-read, rarely-changing public lists.
      {
        source: "/api/categories",
        headers: [
          { key: "Cache-Control", value: "public, s-maxage=300, stale-while-revalidate=300" },
        ],
      },
      {
        source: "/api/collections",
        headers: [
          { key: "Cache-Control", value: "public, s-maxage=300, stale-while-revalidate=300" },
        ],
      },
      // Security headers on everything.
      {
        source: "/(.*)",
        headers: [
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // HSTS: enforced by Vercel's edge once HTTPS is confirmed working.
          // Deliberately omits `preload` — submit to hstspreload.org only after
          // the apex + all subdomains are confirmed HTTPS-only.
          ...(process.env.NODE_ENV === "production"
            ? [
                { key: "Content-Security-Policy", value: CSP },
                { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
              ]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
