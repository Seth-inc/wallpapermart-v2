import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { ToastProvider } from "@/components/Toast";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://wallpapermart.com";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0d0d12",
};

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: "WallpaperMart — The Internet's Best Free Wallpapers",
  description:
    "Discover, download, and create stunning wallpapers for every device. AI-generated collections, community uploads, and high-quality images — all free, no watermarks.",
  keywords: "wallpapers, 4K wallpapers, desktop wallpapers, phone wallpapers, AI wallpapers, free wallpapers",
  icons: {
    icon: "/icon.png",
    apple: "/icons/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    title: "WallpaperMart",
    statusBarStyle: "black-translucent",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "WallpaperMart — Free Wallpapers for Every Device",
    description:
      "Discover, download, and create stunning wallpapers for every device. AI-generated collections, community uploads, and high-quality images — all free, no watermarks.",
    url: BASE_URL,
    siteName: "WallpaperMart",
    type: "website",
    locale: "en_US",
    images: [{ url: "/logobig.png", width: 1966, height: 742, alt: "WallpaperMart" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "WallpaperMart — Free Wallpapers for Every Device",
    description:
      "Discover, download, and create stunning wallpapers for every device. AI-generated collections, community uploads, and high-quality images — all free, no watermarks.",
    images: ["/logobig.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${jetbrainsMono.variable} bg-bg text-fg antialiased min-h-screen font-sans`}>
        <AuthProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
