"use client";

import { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import WallpaperGrid from "@/components/WallpaperGrid";
import { TrendingUp, Flame, Clock, Loader2 } from "lucide-react";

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

export default function TrendingPage() {
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"day" | "week" | "month">("week");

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
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
              <TrendingUp size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Trending</h1>
              <p className="text-sm text-slate-500">Most popular wallpapers right now</p>
            </div>
          </div>

          {/* Period filter */}
          <div className="flex gap-2">
            {[
              { key: "day", label: "Today", icon: <Flame size={14} /> },
              { key: "week", label: "This Week", icon: <TrendingUp size={14} /> },
              { key: "month", label: "This Month", icon: <Clock size={14} /> },
            ].map((p) => (
              <button
                key={p.key}
                onClick={() => setPeriod(p.key as typeof period)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
                  period === p.key
                    ? "bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg shadow-orange-500/20"
                    : "bg-white/5 text-slate-400 hover:text-white hover:bg-white/10"
                }`}
              >
                {p.icon}
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 size={40} className="text-neon-blue animate-spin mb-4" />
            <p className="text-slate-500">Loading trending wallpapers...</p>
          </div>
        ) : (
          <WallpaperGrid wallpapers={wallpapers} />
        )}
      </div>
    </AppLayout>
  );
}
