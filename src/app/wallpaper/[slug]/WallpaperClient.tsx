"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WallpaperGrid from "@/components/WallpaperGrid";
import DownloadModal from "@/components/DownloadModal";
import CollectionPicker from "@/components/CollectionPicker";
import ResponsiveWallpaperImage from "@/components/ResponsiveWallpaperImage";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatNumber } from "@/lib/utils";
import {
  Download,
  Heart,
  Eye,
  Share2,
  ArrowLeft,
  Sparkles,
  Maximize2,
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
  mobileUrl?: string | null;
  desktopUrl?: string | null;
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

interface VariantOption {
  key: string;
  label: string;
  detail: string;
}

const FORMAT_OPTIONS = [
  { key: "original", label: "Original" },
  { key: "webp", label: "WebP" },
  { key: "jpeg", label: "JPEG" },
  { key: "png", label: "PNG" },
];

const detailLabel = "text-[10px] font-mono uppercase tracking-[0.16em] text-fg-muted mb-1.5";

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
  const [copied, setCopied] = useState(false);
  const [copiedColor, setCopiedColor] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [variant, setVariant] = useState<string>("original");
  const [format, setFormat] = useState<string>("original");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/wallpapers/${slug}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.wallpaper) {
          setWallpaper(data.wallpaper);
          setRelated(data.related || []);
          setLikeCount(data.wallpaper.likes || 0);
          setDownloadCount(data.wallpaper.downloads || 0);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Fetch like status on mount
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/wallpapers/${slug}/like`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setLiked(Boolean(data.liked));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleLike = async () => {
    setLiked((prev) => !prev);
    setLikeCount((c) => (liked ? c - 1 : c + 1));
    try {
      const res = await fetch(`/api/wallpapers/${slug}/like`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setLiked(data.liked);
        setLikeCount(data.likes);
      }
    } catch {
      setLiked((prev) => !prev);
      setLikeCount((c) => (liked ? c + 1 : c - 1));
    }
  };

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
      <div className="min-h-screen bg-bg">
        <Navbar />
        <div className="pt-20 max-w-6xl mx-auto px-4">
          <div className="animate-pulse space-y-4">
            <Skeleton className="h-5 rounded-full w-24" />
            <div className="bg-surface rounded-hero aspect-video" />
            <Skeleton className="h-8 rounded-full w-1/2" />
          </div>
        </div>
      </div>
    );
  }

  if (!wallpaper) {
    return (
      <div className="min-h-screen bg-bg">
        <Navbar />
        <div className="pt-20 flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <X size={48} className="text-fg-muted mx-auto mb-4" />
            <h1 className="text-xl font-semibold tracking-tight text-fg mb-2">Wallpaper Not Found</h1>
            <Link href="/explore" className="btn-ghost px-6 py-2.5 text-sm inline-flex items-center gap-2">
              <ArrowLeft size={16} />
              Back to Explore
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Real variant options — only those with an actual stored file.
  const variants: VariantOption[] = [
    {
      key: "original",
      label: "Original",
      detail: `${wallpaper.originalWidth}×${wallpaper.originalHeight}`,
    },
    ...(wallpaper.desktopUrl
      ? [{ key: "desktop", label: "Desktop", detail: "Optimized for desktop" }]
      : []),
    ...(wallpaper.mobileUrl
      ? [{ key: "mobile", label: "Mobile", detail: "Optimized for mobile" }]
      : []),
    ...(wallpaper.previewUrl
      ? [{ key: "preview", label: "Preview", detail: "Compact preview" }]
      : []),
  ];

  const selectedVariant = variants.find((v) => v.key === variant) ?? variants[0];
  const downloadUrl = `/api/wallpapers/${slug}/download?variant=${selectedVariant.key}&format=${format}`;

  const openDownloadModal = (variantKey?: string, formatKey?: string) => {
    setVariant(variantKey || "original");
    setFormat(formatKey || "original");
    setShowDownloadModal(true);
  };

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />

      {/* Download Modal */}
      <DownloadModal
        isOpen={showDownloadModal}
        onClose={() => setShowDownloadModal(false)}
        downloadUrl={downloadUrl}
        wallpaperTitle={wallpaper.title}
        resolution={`${selectedVariant.label}${selectedVariant.key === "original" ? ` (${selectedVariant.detail})` : ""}`}
        imageUrl={wallpaper.thumbnailUrl || wallpaper.imageUrl}
        format={format === "original" ? undefined : format}
        onDownload={() => setDownloadCount((c) => c + 1)}
      />

      {/* Fullscreen Preview */}
      {showPreview && (
        <div
          className="fixed inset-0 z-[100] bg-black flex items-center justify-center cursor-zoom-out"
          onClick={() => setShowPreview(false)}
        >
          <button
            className="absolute top-4 right-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-fg z-10"
            onClick={() => setShowPreview(false)}
            aria-label="Close preview"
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
            className="inline-flex items-center gap-2 text-sm text-fg-muted hover:text-fg mb-4 transition"
          >
            <ArrowLeft size={16} />
            Back
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-2">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-5">
              {/* Image */}
              <div
                className="relative rounded-hero overflow-hidden bg-raised cursor-zoom-in group border border-line"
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
                  <span className="absolute top-4 left-4">
                    <Badge variant="default">
                      <Sparkles size={12} /> AI Generated
                    </Badge>
                  </span>
                )}
              </div>

              {/* Title & Stats */}
              <div>
                <h1 className="display text-3xl sm:text-4xl text-fg">{wallpaper.title}</h1>
                <div className="spec flex items-center gap-5 mt-3 text-fg-muted">
                  <span className="flex items-center gap-2"><Eye size={14} /> {formatNumber(wallpaper.views)}</span>
                  <span className="flex items-center gap-2"><Download size={14} /> {formatNumber(downloadCount)}</span>
                  <span className="flex items-center gap-2"><Heart size={14} /> {formatNumber(likeCount)}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={handleLike}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-full border transition ${
                    liked
                      ? "bg-danger/10 border-danger/30 text-danger"
                      : "border-line-strong text-fg-secondary hover:bg-white/5"
                  }`}
                >
                  <Heart size={16} fill={liked ? "currentColor" : "none"} />
                  {liked ? "Liked" : "Like"}
                </button>
                <button
                  onClick={handleShare}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-line-strong text-fg-secondary hover:bg-white/5 transition"
                >
                  {copied ? <Check size={16} className="text-success" /> : <Share2 size={16} />}
                  {copied ? "Copied!" : "Share"}
                </button>
                <CollectionPicker wallpaperId={wallpaper.id} title={wallpaper.title} />
                <a
                  href={wallpaper.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-line-strong text-fg-secondary hover:bg-white/5 transition"
                >
                  <ExternalLink size={16} />
                  Open
                </a>
              </div>

              {/* Description */}
              {wallpaper.description && (
                <p className="text-fg-secondary text-sm leading-relaxed">{wallpaper.description}</p>
              )}

              {/* Details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-card bg-surface border border-line">
                <div>
                  <p className={detailLabel}>Resolution</p>
                  <p className="text-sm text-fg">{wallpaper.originalWidth}×{wallpaper.originalHeight}</p>
                </div>
                <div>
                  <p className={detailLabel}>Category</p>
                  <p className="text-sm text-fg">{wallpaper.category || "General"}</p>
                </div>
                <div>
                  <p className={detailLabel}>Creator</p>
                  <p className="text-sm text-fg">{wallpaper.creatorName || "Unknown"}</p>
                </div>
                <div>
                  <p className={detailLabel}>Added</p>
                  <p className="text-sm text-fg">{new Date(wallpaper.createdAt).toLocaleDateString()}</p>
                </div>
              </div>

              {/* Tags */}
              {wallpaper.tags && wallpaper.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {wallpaper.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/search?q=${tag}`}
                      className="px-4 py-1.5 rounded-full bg-white/5 text-xs text-fg-secondary hover:bg-white/10 hover:text-fg transition"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              )}

              {/* Colors */}
              {wallpaper.colors && wallpaper.colors.length > 0 && (
                <div>
                  <p className="eyebrow mb-2 text-fg-muted">Color Palette</p>
                  <div className="flex gap-2">
                    {wallpaper.colors.map((color, i) => (
                      <button
                        key={i}
                        onClick={() => handleCopyColor(color)}
                        className="relative group"
                        title={color}
                      >
                        <div
                          className="w-10 h-10 rounded-full border border-line hover:scale-110 transition cursor-pointer"
                          style={{ backgroundColor: color }}
                        />
                        {copiedColor === color && (
                          <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 rounded-full bg-success text-[10px] text-white whitespace-nowrap">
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
                <div className="p-5 rounded-panel bg-surface border border-line">
                  <button
                    onClick={() => openDownloadModal()}
                    className="btn-primary w-full py-3.5 text-base font-semibold"
                  >
                    <Download size={18} />
                    Free Download
                  </button>
                  <p className="spec text-center text-fg-faint mt-2.5">
                    {wallpaper.originalWidth}×{wallpaper.originalHeight} • No watermark
                  </p>
                </div>

                {/* Real variant options */}
                <div className="p-5 rounded-panel bg-surface border border-line">
                  <p className="eyebrow mb-3 text-fg-muted">Choose Size</p>
                  <div className="space-y-1">
                    {variants.map((v) => (
                      <button
                        key={v.key}
                        onClick={() => openDownloadModal(v.key, format)}
                        className={`w-full flex items-center justify-between px-4 py-2.5 rounded-full transition ${
                          variant === v.key
                            ? "bg-white/10 text-fg"
                            : "hover:bg-white/5 text-fg-secondary"
                        }`}
                      >
                        <span className="text-sm">{v.label}</span>
                        <span className="spec text-fg-muted">{v.detail}</span>
                      </button>
                    ))}
                  </div>

                  <p className="eyebrow mt-4 mb-2 text-fg-muted">Format</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {FORMAT_OPTIONS.map((f) => (
                      <button
                        key={f.key}
                        onClick={() => openDownloadModal(variant, f.key)}
                        className={`px-3.5 py-1.5 rounded-full text-xs transition ${
                          format === f.key
                            ? "bg-white/10 text-fg"
                            : "bg-white/5 text-fg-muted hover:text-fg"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <p className="spec mt-3 text-fg-faint">
                    WebP / JPEG / PNG are converted on the fly by the server.
                  </p>
                </div>

                {/* Info */}
                <div className="p-4 rounded-card bg-surface border border-line">
                  <div className="flex gap-3">
                    <Info size={15} className="text-fg-muted shrink-0 mt-0.5" />
                    <p className="text-xs text-fg-muted leading-relaxed">
                      All wallpapers are free to download. Please credit the creator when sharing.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Related */}
          {related.length > 0 && (
            <div className="mt-20">
              <div className="mb-10">
                <p className="eyebrow mb-3">Related</p>
                <h2 className="text-3xl font-semibold tracking-tight text-fg">More like this</h2>
              </div>
              <WallpaperGrid wallpapers={related} />
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
