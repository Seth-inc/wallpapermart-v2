import Image from "next/image";

/**
 * Subset of the wallpaper shape the responsive image needs to pick a variant.
 */
export interface ResponsiveWallpaper {
  title: string;
  imageUrl: string;
  thumbnailUrl?: string | null;
  previewUrl?: string | null;
  mobileUrl?: string | null;
  desktopUrl?: string | null;
  originalWidth: number;
  originalHeight: number;
}

type Variant = "card" | "detail" | "preview";

interface ResponsiveWallpaperImageProps {
  wallpaper: ResponsiveWallpaper;
  /**
   * Which image variant to render:
   *   - card    → thumbnail (fastest; grids & lists)
   *   - detail  → preview   (higher-res; wallpaper page hero)
   *   - preview → original  (fullscreen lightbox)
   */
  variant?: Variant;
  priority?: boolean;
  sizes?: string;
  className?: string;
}

const CARD_SIZES =
  "(max-width: 480px) 100vw, (max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw";
const DETAIL_SIZES = "(max-width: 1024px) 100vw, 66vw";

function pickVariant(wallpaper: ResponsiveWallpaper, variant: Variant): string {
  switch (variant) {
    case "card":
      return wallpaper.thumbnailUrl || wallpaper.previewUrl || wallpaper.imageUrl;
    case "detail":
      return wallpaper.previewUrl || wallpaper.imageUrl;
    case "preview":
    default:
      return wallpaper.imageUrl;
  }
}

/**
 * Renders a wallpaper through `next/image` with the right variant and
 * responsive `sizes` for its context. Always fills its parent, which must
 * be `position: relative` (same contract as the raw `<Image fill>`).
 */
export default function ResponsiveWallpaperImage({
  wallpaper,
  variant = "card",
  priority,
  sizes,
  className,
}: ResponsiveWallpaperImageProps) {
  return (
    <Image
      src={pickVariant(wallpaper, variant)}
      alt={wallpaper.title}
      fill
      className={className}
      sizes={sizes ?? (variant === "card" ? CARD_SIZES : DETAIL_SIZES)}
      priority={priority}
    />
  );
}
