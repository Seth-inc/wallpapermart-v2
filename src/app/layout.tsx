import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { ToastProvider } from "@/components/Toast";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://wallpapermart.com";

export const metadata: Metadata = {
  title: "WallpaperMart — The Internet's Best Free Wallpapers",
  description:
    "Discover, download, and create stunning wallpapers for every device. AI-generated collections, community uploads, and high-quality images — all free, no watermarks.",
  keywords: "wallpapers, 4K wallpapers, desktop wallpapers, phone wallpapers, AI wallpapers, free wallpapers",
  openGraph: {
    title: "WallpaperMart — Free Wallpapers for Every Device",
    description:
      "Discover, download, and create stunning wallpapers for every device. AI-generated collections, community uploads, and high-quality images — all free, no watermarks.",
    url: BASE_URL,
    siteName: "WallpaperMart",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "WallpaperMart — Free Wallpapers for Every Device",
    description:
      "Discover, download, and create stunning wallpapers for every device. AI-generated collections, community uploads, and high-quality images — all free, no watermarks.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-dark-950 text-slate-200 antialiased min-h-screen">
        <AuthProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
