import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";

export const metadata: Metadata = {
  title: "WallpaperMart — The Internet's Best Free Wallpapers",
  description:
    "Discover, download, and create stunning wallpapers for every device. AI-generated collections, community uploads, and high-quality images — all free, no watermarks.",
  keywords: "wallpapers, 4K wallpapers, desktop wallpapers, phone wallpapers, AI wallpapers, free wallpapers",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-dark-950 text-slate-200 antialiased min-h-screen">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
