import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

/** Shimmer placeholder block. Pair with a wallpaper-card-sized container for grid loaders. */
export function Skeleton({ className }: SkeletonProps) {
  return <div className={cn("animate-pulse rounded-lg bg-white/8", className)} aria-hidden />;
}

interface WallpaperCardSkeletonProps extends SkeletonProps {
  /** Explicit image-area height (px). Omit to use the default 4:3 ratio. */
  height?: number;
}

/** A full wallpaper-card skeleton — used by grid loading states. */
export function WallpaperCardSkeleton({ className, height }: WallpaperCardSkeletonProps) {
  return (
    <div className={cn("rounded-card border border-line bg-surface overflow-hidden", className)} aria-hidden>
      <div className="relative w-full" style={height ? { height: `${height}px` } : { aspectRatio: "4 / 3" }}>
        <Skeleton className="absolute inset-0 h-full w-full rounded-none" />
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <div className="min-w-0 flex-1">
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="mt-2 h-2.5 w-1/3" />
        </div>
        <Skeleton className="h-3.5 w-10" />
      </div>
    </div>
  );
}
