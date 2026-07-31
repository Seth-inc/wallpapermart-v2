"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WallpaperGrid from "@/components/WallpaperGrid";
import DownloadModal from "@/components/DownloadModal";
import CollectionPicker from "@/components/CollectionPicker";
import ResponsiveWallpaperImage from "@/components/ResponsiveWallpaperImage";
import {
  Download,
  Heart,
  Eye,
  Monitor,
  Smartphone,
  Tablet,
  Share2,
  ArrowLeft,
  Sparkles,
  Calendar,
  Maximize2,
  ChevronDown,
  Check,
  Copy,
  ExternalLink,
  X,
  Info,
} from "lucide-react";

interface WallpaperData {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  imageUrl: string;
  thumbnailUrl: string | null;
  previewUrl?: string | null;
  originalWidth: number;
  originalHeight: number;
  category: string | null;
  tags: string[] | null;
  colors: string[] | null;
  views: number;
  downloads: number;
  likes: number;
  isAiGenerated: boolean;
  aiModel: string | null;
  creatorName: string | null;
  createdAt: string;
}

const RESOLUTIONS = {
  Desktop: [
    { label: "HD 720p", width: 1280, height: 720 },
    { label: "Full HD 1080p", width: 1920, height: 1080 },
    { label: "2K QHD", width: 2560, height: 1440 },
    { label: "4K UHD", width: 3840, height: 2160 },
  ],
  Mobile: [
    { label: "iPhone", width: 1179, height: 2556 },
    { label: "Android", width: 1080, height: 2400 },
  ],
  Tablet: [
    { label: "iPad", width: 2048, height: 2732 },
    { label: "Surface", width: 2880, height: 1920 },
  ],
};

function formatNumber(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

interface WallpaperClientProps {
  slug: string;
}

export default function WallpaperClient({ slug }: WallpaperClientProps) {
  const [wallpaper, setWallpaper] = useState<WallpaperData | null>(null);
  const [related, setRelated] = useState<WallpaperData[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [downloadCount, setDownloadCount] = useState(0);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedColor, setCopiedColor] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [selectedResolution, setSelectedResolution] = useState<string>("");

  useEffect(() => {
    const fetchWallpaper = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/wallpapers/${slug}`);
        const data = await res.json();
        if (data.wallpaper) {
          setWallpaper(data.wallpaper);
          setRelated(data.related || []);
          setLikeCount(data.wallpaper.likes || 0);
          setDownloadCount(data.wallpaper.downloads || 0);
        }
      } catch {
        // ignore
      }
      setLoading(false);
    };
    fetchWallpaper();
  }, [slug]);

  // Fetch like status on mount
  useEffect(() => {
    const fetchLikeStatus = async () => {
      try {
        const res = await fetch(`/api/wallpapers/${slug}/like`);
        if (res.ok) {
          const data = await res.json();
          setLiked(data.liked);
        }
      } catch {
        // ignore
      }
    };
    fetchLikeStatus();
  }, [slug]);

  const handleLike = async () => {
    // Optimistic toggle
    setLiked((prev) => !prev);
    setLikeCount((c) => (liked ? c - 1 : c + 1));
    try {
      const res = await fetch(`/api/wallpapers/${slug}/like`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        // Sync with server response
        setLiked(data.liked);
        setLikeCount(data.likes);
      }
    } catch {
      // Revert on error
      setLiked((prev) => !prev);
      setLikeCount((c) => (liked ? c + 1 : c - 1));
    }
  };

  const openDownloadModal = (resolution?: string) => {
    if (wallpaper) {
      setSelectedResolution(resolution || `Original (${wallpaper.originalWidth}×${wallpaper.originalHeight})`);
      setShowDownloadModal(true);
    }
  };

  const executeDownload = useCallback(async () => {
    if (!wallpaper) return;
    try {
      await fetch(`/api/wallpapers/${slug}/download`, { method: "POST" });
      setDownloadCount((c) => c + 1);

      // Open image in new tab
      window.open(wallpaper.imageUrl, "_blank");
    } catch (err) {
      console.error("Download error:", err);
    }
  }, [wallpaper, slug]);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: wallpaper?.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {}
  };

  const handleCopyColor = async (color: string) => {
    await navigator.clipboard.writeText(color);
    setCopiedColor(color);
    setTimeout(() => setCopiedColor(null), 1500);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950">
        <Navbar />
        <div className="pt-20 max-w-6xl mx-auto px-4">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-dark-800 rounded w-24" />
            <div className="bg-dark-800 rounded-2xl aspect-video" />
            <div className="h-8 bg-dark-800 rounded w-1/2" />
          </div>
        </div>
      </div>
    );
  }

  if (!wallpaper) {
    return (
      <div className="min-h-screen bg-dark-950">
        <Navbar />
        <div className="pt-20 flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <X size={48} className="text-slate-600 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-white mb-2">Wallpaper Not Found</h1>
            <Link href="/explore" className="text-neon-blue hover:underline text-sm">
              ← Back to Explore
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-950">
      <Navbar />

      {/* Download Modal */}
      <DownloadModal
        isOpen={showDownloadModal}
        onClose={() => setShowDownloadModal(false)}
        onDownload={executeDownload}
        wallpaperTitle={wallpaper.title}
        resolution={selectedResolution}
        imageUrl={wallpaper.thumbnailUrl || wallpaper.imageUrl}
      />

      {/* Fullscreen Preview */}
      {showPreview && (
        <div
          className="fixed inset-0 z-[100] bg-black flex items-center justify-center cursor-zoom-out"
          onClick={() => setShowPreview(false)}
        >
          <button
            className="absolute top-4 right-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white z-10"
            onClick={() => setShowPreview(false)}
          >
            <X size={24} />
          </button>
          <Image
            src={wallpaper.imageUrl}
            alt={wallpaper.title}
            fill
            className="object-contain"
            sizes="100vw"
          />
        </div>
      )}

      <div className="pt-20 pb-12">
        <div className="max-w-6xl mx-auto px-4">
          {/* Back link */}
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-4 transition"
          >
            <ArrowLeft size={16} />
            Back
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-4">
              {/* Image */}
              <div
                className="relative rounded-2xl overflow-hidden bg-dark-800 cursor-zoom-in group"
                onClick={() => setShowPreview(true)}
              >
                <div style={{ aspectRatio: `${wallpaper.originalWidth}/${wallpaper.originalHeight}`, maxHeight: "70vh" }}>
                  <ResponsiveWallpaperImage
                    wallpaper={wallpaper}
                    variant="detail"
                    priority
                    className="object-contain"
                  />
                </div>
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                  <Maximize2 size={32} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                {wallpaper.isAiGenerated && (
                  <span className="absolute top-3 left-3 px-2 py-1 rounded-lg bg-purple-500/80 text-white text-xs font-medium flex items-center gap-1">
                    <Sparkles size={12} /> AI
                  </span>
                )}
              </div>

              {/* Title & Stats */}
              <div>
                <h1 className="text-2xl font-bold text-white mb-2">{wallpaper.title}</h1>
                <div className="flex items-center gap-4 text-sm text-slate-400">
                  <span className="flex items-center gap-1"><Eye size={14} /> {formatNumber(wallpaper.views)}</span>
                  <span className="flex items-center gap-1"><Download size={14} /> {formatNumber(downloadCount)}</span>
                  <span className="flex items-center gap-1"><Heart size={14} /> {formatNumber(likeCount)}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleLike}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition ${
                    liked
                      ? "bg-red-500/10 border-red-500/30 text-red-400"
                      : "border-white/10 text-slate-300 hover:bg-white/5"
                  }`}
                >
                  <Heart size={16} fill={liked ? "currentColor" : "none"} />
                  {liked ? "Liked" : "Like"}
                </button>
                <button
                  onClick={handleShare}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 text-slate-300 hover:bg-white/5 transition"
                >
                  {copied ? <Check size={16} className="text-green-400" /> : <Share2 size={16} />}
                  {copied ? "Copied!" : "Share"}
                </button>
                <CollectionPicker wallpaperId={wallpaper.id} title={wallpaper.title} />
                <a
                  href={wallpaper.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 text-slate-300 hover:bg-white/5 transition"
                >
                  <ExternalLink size={16} />
                  Open
                </a>
              </div>

              {/* Description */}
              {wallpaper.description && (
                <p className="text-slate-400 text-sm leading-relaxed">{wallpaper.description}</p>
              )}

              {/* Details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-white/3 border border-white/5">
                <div>
                  <p className="text-[10px] text-slate-500 uppercase mb-1">Resolution</p>
                  <p className="text-sm text-white">{wallpaper.originalWidth}×{wallpaper.originalHeight}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 uppercase mb-1">Category</p>
                  <p className="text-sm text-white">{wallpaper.category || "General"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 uppercase mb-1">Creator</p>
                  <p className="text-sm text-white">{wallpaper.creatorName || "Unknown"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 uppercase mb-1">Added</p>
                  <p className="text-sm text-white">{new Date(wallpaper.createdAt).toLocaleDateString()}</p>
                </div>
              </div>

              {/* Tags */}
              {wallpaper.tags && wallpaper.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {wallpaper.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/search?q=${tag}`}
                      className="px-3 py-1.5 rounded-lg bg-white/5 text-xs text-slate-400 hover:bg-white/10 hover:text-white transition"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              )}

              {/* Colors */}
              {wallpaper.colors && wallpaper.colors.length > 0 && (
                <div>
                  <p className="text-xs text-slate-500 mb-2">Color Palette</p>
                  <div className="flex gap-2">
                    {wallpaper.colors.map((color, i) => (
                      <button
                        key={i}
                        onClick={() => handleCopyColor(color)}
                        className="relative group"
                        title={color}
                      >
                        <div
                          className="w-10 h-10 rounded-lg border border-white/10 hover:scale-110 transition cursor-pointer"
                          style={{ backgroundColor: color }}
                        />
                        {copiedColor === color && (
                          <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-green-500 text-[10px] text-white whitespace-nowrap">
                            Copied!
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar - Download Panel */}
            <div className="lg:col-span-1">
              <div className="sticky top-20 space-y-4">
                {/* Main download button */}
                <div className="p-5 rounded-2xl bg-white/3 border border-white/5">
                  <button
                    onClick={() => openDownloadModal()}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition shadow-lg"
                  >
                    <Download size={18} />
                    Free Download
                  </button>
                  <p className="text-center text-[10px] text-slate-500 mt-2">
                    {wallpaper.originalWidth}×{wallpaper.originalHeight} • No watermark
                  </p>
                </div>

                {/* Resolution options */}
                <div className="p-4 rounded-2xl bg-white/3 border border-white/5">
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-3">Choose Size</p>

                  {Object.entries(RESOLUTIONS).map(([category, sizes]) => (
                    <div key={category} className="mb-2 last:mb-0">
                      <button
                        onClick={() => setExpandedCategory(expandedCategory === category ? null : category)}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white/5 transition"
                      >
                        <span className="flex items-center gap-2 text-sm text-slate-300">
                          {category === "Desktop" && <Monitor size={14} />}
                          {category === "Mobile" && <Smartphone size={14} />}
                          {category === "Tablet" && <Tablet size={14} />}
                          {category}
                        </span>
                        <ChevronDown
                          size={14}
                          className={`text-slate-500 transition-transform ${expandedCategory === category ? "rotate-180" : ""}`}
                        />
                      </button>

                      {expandedCategory === category && (
                        <div className="mt-1 ml-6 space-y-1">
                          {sizes.map((size) => (
                            <button
                              key={size.label}
                              onClick={() => openDownloadModal(`${size.label} (${size.width}×${size.height})`)}
                              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-slate-400 hover:bg-white/5 hover:text-white transition"
                            >
                              <span>{size.label}</span>
                              <span className="text-[10px] text-slate-600">{size.width}×{size.height}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Info */}
                <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/10">
                  <div className="flex gap-3">
                    <Info size={16} className="text-blue-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-400">
                      All wallpapers are free to download. Please credit the creator when sharing.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Related */}
          {related.length > 0 && (
            <div className="mt-16">
              <h2 className="text-xl font-bold text-white mb-6">More Like This</h2>
              <WallpaperGrid wallpapers={related} />
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
