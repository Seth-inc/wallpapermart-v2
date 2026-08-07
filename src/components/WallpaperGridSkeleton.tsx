import { WallpaperCardSkeleton } from "@/components/ui/Skeleton";

/**
 * Skeleton placeholder for wallpaper grids — mirrors the masonry layout and
 * variable card heights (same clamp as WallpaperCard) so lazy-loaded results
 * don't jump the page.
 */
export default function WallpaperGridSkeleton({ count = 8 }: { count?: number }) {
  // Deterministic pseudo-aspect-ratio sequence so heights vary like real cards.
  const heights = [340, 260, 300, 380, 240, 320, 280, 360];

  return (
    <div className="masonry-grid">
      {Array.from({ length: count }).map((_, i) => (
        <WallpaperCardSkeleton key={i} className="masonry-item" height={heights[i % heights.length]} />
      ))}
    </div>
  );
}
