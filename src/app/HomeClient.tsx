"use client";

import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WallpaperGrid from "@/components/WallpaperGrid";
import {
  TrendingUp,
  Clock,
  Star,
  Sparkles,
  Download,
  Eye,
  ArrowRight,
  Zap,
  Shield,
  Smartphone,
  Monitor,
  Heart,
  ChevronRight,
  Play,
} from "lucide-react";

interface WallpaperData {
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

interface CategoryData {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
  wallpaperCount: number;
  description: string | null;
}

interface CollectionData {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  coverImage: string | null;
  wallpaperCount: number;
}

interface HomeProps {
  data: {
    trending: WallpaperData[];
    newest: WallpaperData[];
    featured: WallpaperData[];
    aiWallpapers: WallpaperData[];
    categories: CategoryData[];
    collections: CollectionData[];
    stats: {
      totalWallpapers: number;
      totalDownloads: number;
      totalViews: number;
    };
  };
}

function formatNumber(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

export default function HomeClient({ data }: HomeProps) {
  useEffect(() => {
    if (data.trending.length === 0) {
      fetch("/api/seed", { method: "POST" }).then(() => {
        window.location.reload();
      });
    }
  }, [data.trending.length]);

  const heroWallpaper = data.featured[0] || data.trending[0];

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Hero Section */}
      <section className="relative min-h-[95vh] flex items-center justify-center overflow-hidden">
        {/* Animated background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neon-blue/10 via-dark-950 to-dark-950" />
          <div className="absolute top-20 left-1/4 w-[500px] h-[500px] bg-neon-blue/8 rounded-full blur-[150px] animate-float" />
          <div className="absolute bottom-20 right-1/4 w-[400px] h-[400px] bg-neon-purple/8 rounded-full blur-[150px] animate-float" style={{ animationDelay: "2s" }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-neon-pink/5 rounded-full blur-[200px] animate-float" style={{ animationDelay: "4s" }} />

          {/* Subtle grid */}
          <div
            className="absolute inset-0 opacity-[0.02]"
            style={{
              backgroundImage: "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)",
              backgroundSize: "80px 80px",
            }}
          />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 text-center">
          <div className="animate-fade-in-up">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/5 border border-white/10 mb-8 backdrop-blur-sm">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-xs text-green-400 font-medium">Live</span>
              </div>
              <span className="w-px h-4 bg-white/20" />
              <Sparkles size={14} className="text-neon-purple" />
              <span className="text-xs text-slate-300">AI-powered • Always fresh • Always free</span>
            </div>

            <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-6 leading-[0.9]">
              <span className="text-white block">Every Screen</span>
              <span className="text-gradient block mt-2">Deserves Perfection</span>
            </h1>

            <p className="text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto mb-12 leading-relaxed">
              Discover thousands of stunning wallpapers for every device. AI-generated collections, community favorites — all completely free, no watermarks.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
              <Link
                href="/explore"
                className="btn-primary px-8 py-4 rounded-2xl text-white font-semibold flex items-center gap-3 text-lg group"
              >
                Explore Wallpapers
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/ai-gallery"
                className="px-8 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-semibold hover:bg-white/10 hover:border-white/20 transition-all flex items-center gap-3 group"
              >
                <Play size={18} className="text-neon-purple" />
                AI Gallery
                <Sparkles size={16} className="text-neon-purple group-hover:rotate-12 transition-transform" />
              </Link>
            </div>

            {/* Stats */}
            <div className="inline-flex items-center gap-8 sm:gap-12 px-8 py-5 rounded-2xl glass">
              <div className="text-center">
                <p className="text-3xl sm:text-4xl font-bold text-white">{formatNumber(data.stats.totalWallpapers)}</p>
                <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider">Wallpapers</p>
              </div>
              <div className="w-px h-12 bg-white/10" />
              <div className="text-center">
                <p className="text-3xl sm:text-4xl font-bold text-white">{formatNumber(data.stats.totalDownloads)}</p>
                <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider">Downloads</p>
              </div>
              <div className="w-px h-12 bg-white/10" />
              <div className="text-center">
                <p className="text-3xl sm:text-4xl font-bold text-white">{formatNumber(data.stats.totalViews)}</p>
                <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider">Views</p>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2">
          <div className="w-7 h-12 rounded-full border-2 border-white/20 flex items-start justify-center pt-2">
            <div className="w-1.5 h-3 rounded-full bg-white/40 animate-bounce" />
          </div>
        </div>
      </section>

      {/* Featured Preview */}
      {heroWallpaper && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-24 relative z-10 mb-20">
          <Link href={`/wallpaper/${heroWallpaper.slug}`} className="block group">
            <div className="relative h-72 sm:h-96 md:h-[500px] rounded-3xl overflow-hidden neon-glow">
              <Image
                src={heroWallpaper.imageUrl}
                alt={heroWallpaper.title}
                fill
                className="object-cover transition-transform duration-1000 group-hover:scale-105"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-transparent" />
              
              <div className="absolute bottom-8 left-8 right-8">
                <div className="flex items-center gap-3 mb-3">
                  {heroWallpaper.isAiGenerated && (
                    <span className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-neon-purple to-neon-pink text-[11px] font-semibold text-white flex items-center gap-1.5 shadow-lg">
                      <Sparkles size={12} /> AI Generated
                    </span>
                  )}
                  <span className="px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-sm text-[11px] font-medium text-white flex items-center gap-1.5">
                    <Star size={12} className="text-yellow-400" /> Featured
                  </span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">{heroWallpaper.title}</h2>
                <div className="flex items-center gap-6 text-sm text-slate-300">
                  <span className="flex items-center gap-2"><Eye size={16} /> {formatNumber(heroWallpaper.views)} views</span>
                  <span className="flex items-center gap-2"><Download size={16} /> {formatNumber(heroWallpaper.downloads)} downloads</span>
                  <span className="flex items-center gap-2"><Heart size={16} /> {formatNumber(heroWallpaper.likes)} likes</span>
                </div>
              </div>

              <div className="absolute top-8 right-8 opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="px-4 py-2 rounded-xl bg-white/10 backdrop-blur-md text-sm text-white flex items-center gap-2">
                  View Wallpaper <ChevronRight size={16} />
                </div>
              </div>
            </div>
          </Link>
        </section>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Categories */}
        {data.categories.length > 0 && (
          <section className="mb-24">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mb-1">Browse Categories</h2>
                <p className="text-sm text-slate-500">Find wallpapers by theme</p>
              </div>
              <Link href="/categories" className="text-sm text-neon-blue hover:text-neon-blue/80 flex items-center gap-1.5 transition group">
                View All <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {data.categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/search?q=${cat.slug}`}
                  className="group glass rounded-2xl p-5 text-center hover:border-neon-blue/30 transition-all card-hover relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-neon-blue/0 to-neon-purple/0 group-hover:from-neon-blue/5 group-hover:to-neon-purple/5 transition-all" />
                  <div className="relative z-10">
                    <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">{cat.icon || "🖼️"}</div>
                    <p className="text-sm font-semibold text-white group-hover:text-neon-blue transition">{cat.name}</p>
                    <p className="text-[10px] text-slate-500 mt-1">{cat.wallpaperCount} wallpapers</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Trending */}
        {data.trending.length > 0 && (
          <section className="mb-24">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
                  <TrendingUp size={24} className="text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">Trending Now</h2>
                  <p className="text-xs text-slate-500">Most viewed this week</p>
                </div>
              </div>
              <Link href="/explore?sort=trending" className="text-sm text-neon-blue hover:text-neon-blue/80 flex items-center gap-1.5 transition group">
                See More <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            <WallpaperGrid wallpapers={data.trending} />
          </section>
        )}

        {/* New Arrivals */}
        {data.newest.length > 0 && (
          <section className="mb-24">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-green-500/20">
                  <Clock size={24} className="text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">New Arrivals</h2>
                  <p className="text-xs text-slate-500">Fresh wallpapers just added</p>
                </div>
              </div>
              <Link href="/explore?sort=latest" className="text-sm text-neon-blue hover:text-neon-blue/80 flex items-center gap-1.5 transition group">
                See More <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            <WallpaperGrid wallpapers={data.newest} />
          </section>
        )}

        {/* AI Generated Section */}
        {data.aiWallpapers.length > 0 && (
          <section className="mb-24">
            <div className="relative glass rounded-3xl p-8 sm:p-10 overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 bg-neon-purple/10 rounded-full blur-[150px]" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-neon-pink/10 rounded-full blur-[100px]" />
              
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
                      <Sparkles size={24} className="text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-white">AI Generated</h2>
                      <p className="text-xs text-slate-500">Created by our AI engine</p>
                    </div>
                  </div>
                  <Link href="/ai-gallery" className="text-sm text-neon-purple hover:text-neon-purple/80 flex items-center gap-1.5 transition group">
                    AI Gallery <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
                <WallpaperGrid wallpapers={data.aiWallpapers} />
              </div>
            </div>
          </section>
        )}

        {/* Featured Collections */}
        {data.collections.length > 0 && (
          <section className="mb-24">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                  <Star size={24} className="text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">Featured Collections</h2>
                  <p className="text-xs text-slate-500">Curated wallpaper sets</p>
                </div>
              </div>
              <Link href="/collections" className="text-sm text-neon-blue hover:text-neon-blue/80 flex items-center gap-1.5 transition group">
                All Collections <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {data.collections.map((col) => (
                <Link
                  key={col.id}
                  href={`/collections/${col.slug}`}
                  className="group relative h-56 rounded-2xl overflow-hidden card-hover border border-white/5"
                >
                  {col.coverImage ? (
                    <Image src={col.coverImage} alt={col.name} fill className="object-cover transition-transform duration-700 group-hover:scale-110" />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-dark-800 to-dark-700" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5">
                    <h3 className="text-xl font-bold text-white mb-1 group-hover:text-neon-blue transition">{col.name}</h3>
                    <p className="text-sm text-slate-300 line-clamp-1">{col.description}</p>
                    <p className="text-xs text-slate-500 mt-2">{col.wallpaperCount} wallpapers</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Features */}
        <section className="mb-24">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Why WallpaperMart?</h2>
            <p className="text-slate-400 max-w-xl mx-auto">Built for wallpaper enthusiasts. Every feature matters.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: <Zap size={28} />, title: "Lightning Fast", desc: "Optimized CDN delivery for instant downloads worldwide", color: "from-yellow-500 to-orange-500" },
              { icon: <Shield size={28} />, title: "No Watermarks", desc: "Every wallpaper is completely free to use", color: "from-green-500 to-emerald-500" },
              { icon: <Smartphone size={28} />, title: "Every Device", desc: "Desktop, phone, tablet, ultrawide & custom sizes", color: "from-blue-500 to-cyan-500" },
              { icon: <Sparkles size={28} />, title: "AI Powered", desc: "Fresh content generated daily by advanced AI", color: "from-purple-500 to-pink-500" },
            ].map((feature, i) => (
              <div key={i} className="glass rounded-2xl p-7 text-center card-hover group">
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center mx-auto mb-5 text-white shadow-lg group-hover:scale-110 transition-transform`}>
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mb-24">
          <div className="glass rounded-3xl p-10 sm:p-14 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-neon-blue/5 via-transparent to-neon-purple/5" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-neon-blue/10 rounded-full blur-[100px]" />
            <div className="relative z-10">
              <div className="flex justify-center gap-5 mb-8">
                <Monitor size={48} className="text-neon-blue" />
                <Smartphone size={40} className="text-neon-purple" />
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                Perfect for Every Screen
              </h2>
              <p className="text-slate-400 max-w-lg mx-auto mb-8 text-lg">
                720p • 1080p • 1440p • 4K • 5K • Ultrawide • iPhone • Android • Tablet • Custom
              </p>
              <Link
                href="/explore"
                className="inline-flex btn-primary px-10 py-4 rounded-2xl text-white font-semibold items-center gap-3 text-lg group"
              >
                Start Browsing <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </section>
      </div>

      <Footer />
    </div>
  );
}
