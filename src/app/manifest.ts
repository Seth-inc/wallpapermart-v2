import type { MetadataRoute } from "next";

const BACKGROUND = "#050506"; // semantic `bg` token
const THEME = "#0d0d12"; // semantic `surface` token

/**
 * Web App Manifest (PWA metadata). Served at /manifest.webmanifest.
 * Icons are square crops of the brand logo generated into /public/icons.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WallpaperMart — Free Wallpapers",
    short_name: "WallpaperMart",
    description:
      "Discover, download, and create stunning wallpapers for every device. AI-generated collections, community uploads, and high-quality images — all free, no watermarks.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: BACKGROUND,
    theme_color: THEME,
    orientation: "any",
    categories: ["photography", "art", "entertainment"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
