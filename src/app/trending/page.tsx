"use client";

import { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import WallpaperGrid from "@/components/WallpaperGrid";
import WallpaperGridSkeleton from "@/components/WallpaperGridSkeleton";
import PageHeader from "@/components/PageHeader";
import { Flame, Clock, TrendingUp } from "lucide-react";

interface Wallpaper {
  id: number;
  title: string;
  slug: string;
  imageUrl: string;
  thumbnailUrl: string | null;
  originalWidth: number;
  originalHeight: number;
  category: string | null;
  views: number;
  downloads: number;
  likes: number;
  isAiGenerated: boolean;
  creatorName: string | null;
}

const PERIODS = [
  { key: "day", label: "Today", icon: <Flame size={14} /> },
  { key: "week", label: "This Week", icon: <TrendingUp size={14} /> },
  { key: "month", label: "This Month", icon: <Clock size={14} /> },
] as const;

type Period = (typeof PERIODS)[number]["key"];

export default function TrendingPage() {
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>("week");

  useEffect(() => {
    const fetchWallpapers = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/wallpapers?sort=trending&limit=30`);
        const data = await res.json();
        setWallpapers(data.wallpapers || []);
      } catch {
        // ignore
      }
      setLoading(false);
    };
    fetchWallpapers();
  }, [period]);

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-8">
        <PageHeader
          eyebrow="Trending"
          title="Loved right now"
          description="The most downloaded wallpapers across the platform this week."
          actions={
            <div className="flex items-center gap-1 p-1 rounded-full bg-surface border border-line">
              {PERIODS.map((p) => (
                <button
                  key={p.key}
                  onClick={() => setPeriod(p.key)}
                  aria-pressed={period === p.key}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition ${
                    period === p.key
                      ? "bg-fg text-[#0a0a0b]"
                      : "text-fg-muted hover:text-fg"
                  }`}
                >
                  {p.icon}
                  {p.label}
                </button>
              ))}
            </div>
          }
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
        {loading ? (
          <WallpaperGridSkeleton count={12} />
        ) : (
          <WallpaperGrid wallpapers={wallpapers} />
        )}
      </div>
    </AppLayout>
  );
}
