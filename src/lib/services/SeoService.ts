export interface WallpaperSeoInput {
  title: string;
  slug: string;
  category?: string | null;
  description?: string | null;
  tags?: string[] | null;
  imageUrl: string;
  thumbnailUrl?: string | null;
  previewUrl?: string | null;
  creatorName?: string | null;
  views?: number;
  downloads?: number;
  likes?: number;
  originalWidth?: number;
  originalHeight?: number;
  isAiGenerated?: boolean;
  createdAt?: Date | string;
}

export interface SEOData {
  title: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogUrl: string;
  twitterCard: "summary_large_image";
  canonical: string;
  jsonLd: Record<string, unknown>;
}

/**
 * Escape a user-controlled string for safe embedding inside a JSON-LD
 * `<script>` block (the object is later serialized with `JSON.stringify`).
 *
 * Replacing `<`, `>`, `&` with their `\u`-escapes means the *serialized*
 * output never contains a literal `</script>` that could break out of the
 * tag, while JSON parsers decode the escapes back to the original values.
 */
function escapeJsonLdValue(value: string): string {
  return value
    .replace(/&/g, "\\u0026")
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e");
}

/**
 * SeoService — generates SEO metadata for wallpaper pages.
 *
 * All metadata is auto-generated from existing wallpaper data
 * with no manual entry required.
 */
export class SeoService {
  /**
   * Generate all SEO metadata for a wallpaper.
   */
  generateSEO(wallpaper: WallpaperSeoInput, baseUrl: string): SEOData {
    const title = this.generateTitle(wallpaper);
    const description = this.generateDescription(wallpaper);
    const ogImage = wallpaper.previewUrl || wallpaper.thumbnailUrl || wallpaper.imageUrl;
    const ogUrl = `${baseUrl}/wallpaper/${wallpaper.slug}`;

    return {
      title,
      metaDescription: description,
      ogTitle: title,
      ogDescription: description,
      ogImage,
      ogUrl,
      twitterCard: "summary_large_image",
      canonical: ogUrl,
      jsonLd: this.generateJsonLd(wallpaper, baseUrl),
    };
  }

  /**
   * Generate a meta title for a wallpaper.
   * Pattern: "{title} — {category} Wallpaper | WallpaperMart"
   */
  generateTitle(wallpaper: { title: string; category?: string | null }): string {
    if (wallpaper.category) {
      return `${wallpaper.title} — ${wallpaper.category} Wallpaper | WallpaperMart`;
    }
    return `${wallpaper.title} | WallpaperMart`;
  }

  /**
   * Generate a meta description from wallpaper data.
   */
  generateDescription(wallpaper: WallpaperSeoInput): string {
    const parts: string[] = [];

    if (wallpaper.description) {
      parts.push(wallpaper.description);
    }

    parts.push(
      `Download ${wallpaper.title}${wallpaper.category ? ` ${wallpaper.category}` : ""} wallpaper.`,
    );

    if (wallpaper.originalWidth && wallpaper.originalHeight) {
      parts.push(`${wallpaper.originalWidth}×${wallpaper.originalHeight} resolution.`);
    }

    if (wallpaper.tags && wallpaper.tags.length > 0) {
      parts.push(`Tags: ${wallpaper.tags.slice(0, 5).join(", ")}.`);
    }

    if (wallpaper.creatorName) {
      parts.push(`By ${wallpaper.creatorName}.`);
    }

    return parts.join(" ").slice(0, 320);
  }

  /**
   * Generate JSON-LD structured data (schema.org/ImageObject + WebPage).
   */
  generateJsonLd(
    wallpaper: WallpaperSeoInput,
    baseUrl: string,
  ): Record<string, unknown> {
    const url = `${baseUrl}/wallpaper/${wallpaper.slug}`;

    // All user-controlled strings are escaped so a value containing
    // `</script>` can't break out of the JSON-LD <script> block.
    const title = escapeJsonLdValue(wallpaper.title);
    const description = escapeJsonLdValue(
      wallpaper.description || `${wallpaper.title} wallpaper`,
    );

    return {
      "@context": "https://schema.org",
      "@type": "ImageObject",
      name: title,
      description,
      contentUrl: escapeJsonLdValue(wallpaper.imageUrl),
      thumbnailUrl: escapeJsonLdValue(wallpaper.thumbnailUrl || wallpaper.imageUrl),
      uploadDate: typeof wallpaper.createdAt === "string"
        ? wallpaper.createdAt
        : wallpaper.createdAt?.toISOString?.() ?? new Date().toISOString(),
      author: wallpaper.creatorName
        ? {
            "@type": "Person",
            name: escapeJsonLdValue(wallpaper.creatorName),
          }
        : undefined,
      ...(wallpaper.originalWidth && wallpaper.originalHeight
        ? {
            width: wallpaper.originalWidth,
            height: wallpaper.originalHeight,
          }
        : {}),
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": url,
      },
    };
  }
}

/** Singleton export */
export const seoService = new SeoService();
