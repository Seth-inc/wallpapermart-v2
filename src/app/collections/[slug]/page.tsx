"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WallpaperGrid from "@/components/WallpaperGrid";
import { ArrowLeft, Layers } from "lucide-react";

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

export default function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/wallpapers?limit=50`)
      .then((r) => r.json())
      .then((data) => {
        setWallpapers(data.wallpapers || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const title = slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="pt-24 pb-8 max-w-7xl mx-auto px-4 sm:px-6">
        <Link href="/collections" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition mb-6">
          <ArrowLeft size={16} />
          Back to Collections
        </Link>

        <div className="flex items-center gap-3 mb-2">
          <Layers size={24} className="text-neon-blue" />
          <h1 className="text-3xl font-bold text-white">{title}</h1>
        </div>
        <p className="text-slate-400 mb-8">{wallpapers.length} wallpapers in this collection</p>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-dark-800 rounded-xl animate-pulse h-48" />
            ))}
          </div>
        ) : (
          <WallpaperGrid wallpapers={wallpapers} />
        )}
      </div>
      <Footer />
    </div>
  );
}
