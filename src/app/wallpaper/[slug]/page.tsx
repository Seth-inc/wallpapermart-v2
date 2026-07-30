import { db } from "@/db";
import { wallpapers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { seoService } from "@/lib/services/SeoService";
import type { Metadata } from "next";
import WallpaperClient from "./WallpaperClient";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://wallpapermart.com";

interface Props {
  params: Promise<{ slug: string }>;
}

/**
 * Generate SEO metadata for a wallpaper page.
 *
 * Uses the SeoService to build title, description, OpenGraph,
 * Twitter card, canonical URL, and JSON-LD structured data.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  const [wallpaper] = await db
    .select({
      title: wallpapers.title,
      slug: wallpapers.slug,
      category: wallpapers.category,
      description: wallpapers.description,
      tags: wallpapers.tags,
      imageUrl: wallpapers.imageUrl,
      thumbnailUrl: wallpapers.thumbnailUrl,
      previewUrl: wallpapers.previewUrl,
      creatorName: wallpapers.creatorName,
      views: wallpapers.views,
      downloads: wallpapers.downloads,
      likes: wallpapers.likes,
      originalWidth: wallpapers.originalWidth,
      originalHeight: wallpapers.originalHeight,
      isAiGenerated: wallpapers.isAiGenerated,
      createdAt: wallpapers.createdAt,
    })
    .from(wallpapers)
    .where(eq(wallpapers.slug, slug))
    .limit(1);

  if (!wallpaper) return {};

  const seo = seoService.generateSEO(
    {
      title: wallpaper.title,
      slug: wallpaper.slug,
      category: wallpaper.category,
      description: wallpaper.description,
      tags: wallpaper.tags ?? [],
      imageUrl: wallpaper.imageUrl,
      thumbnailUrl: wallpaper.thumbnailUrl,
      previewUrl: wallpaper.previewUrl,
      creatorName: wallpaper.creatorName,
      views: wallpaper.views,
      downloads: wallpaper.downloads,
      likes: wallpaper.likes,
      originalWidth: wallpaper.originalWidth,
      originalHeight: wallpaper.originalHeight,
      isAiGenerated: wallpaper.isAiGenerated,
      createdAt: wallpaper.createdAt,
    },
    BASE_URL,
  );

  return {
    title: seo.title,
    description: seo.metaDescription,
    openGraph: {
      title: seo.ogTitle,
      description: seo.ogDescription,
      images: [{ url: seo.ogImage }],
      url: seo.ogUrl,
      type: "article",
    },
    twitter: {
      card: seo.twitterCard,
      title: seo.ogTitle,
      description: seo.ogDescription,
      images: [seo.ogImage],
    },
    alternates: { canonical: seo.canonical },
    other: {
      "application/ld+json": JSON.stringify(seo.jsonLd),
    },
  };
}

/**
 * Server component wrapper for the wallpaper detail page.
 *
 * Resolves the slug from params and delegates rendering
 * to the client component. SEO metadata is handled by
 * generateMetadata above.
 */
export default async function WallpaperPage({ params }: Props) {
  const { slug } = await params;
  return <WallpaperClient slug={slug} />;
}
