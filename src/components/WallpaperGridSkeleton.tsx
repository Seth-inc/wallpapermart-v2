/**
 * Skeleton placeholder for wallpaper grids — matches the masonry layout
 * (variable card heights) so lazy-loaded results don't jump the page.
 */
export default function WallpaperGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-dark-800 rounded-xl animate-pulse"
          style={{ height: `${200 + ((i * 37) % 150)}px` }}
        />
      ))}
    </div>
  );
}
