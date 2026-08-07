"use client";

import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WallpaperGrid from "@/components/WallpaperGrid";
import ResponsiveWallpaperImage from "@/components/ResponsiveWallpaperImage";
import Reveal from "@/components/Reveal";
import { Badge } from "@/components/ui/Badge";
import { formatNumber } from "@/lib/utils";
import {
  ArrowRight,
  Download,
  Eye,
  Heart,
  Sparkles,
  Zap,
  Shield,
  Smartphone,
  Monitor,
} from "lucide-react";

interface WallpaperData {
  id: number;
  title: string;
  slug: string;
  imageUrl: string;
  thumbnailUrl: string | null;
  previewUrl?: string | null;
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
    previewWallpapers: WallpaperData[];
    categories: CategoryData[];
    collections: CollectionData[];
    stats: {
      totalWallpapers: number;
      totalDownloads: number;
      totalViews: number;
    };
  };
}

/** Section heading: mono eyebrow over a display title, optional "see more" link. */
function SectionHeader({
  eyebrow,
  title,
  description,
  href,
  linkLabel,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-6 mb-12">
      <div className="max-w-xl">
        <p className="eyebrow mb-3">{eyebrow}</p>
        <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-fg">{title}</h2>
        {description && <p className="text-fg-muted mt-3 leading-relaxed">{description}</p>}
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className="hidden sm:inline-flex items-center gap-2 text-sm text-fg-muted hover:text-fg transition-colors group shrink-0 pb-1"
        >
          {linkLabel}
          <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
        </Link>
      )}
    </div>
  );
}

const STATS = [
  { key: "totalWallpapers", label: "Wallpapers" },
  { key: "totalDownloads", label: "Downloads" },
  { key: "totalViews", label: "Views" },
] as const;

export default function HomeClient({ data }: HomeProps) {
  const heroWallpaper = data.featured[0] || data.trending[0];

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* ── Hero — type first, nothing else ─────────────── */}
      <section className="relative min-h-[100svh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 glow" />

        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center pt-24">
          <p className="eyebrow animate-fade-in-up">Free wallpapers · AI-generated · No watermarks</p>

          <h1 className="display text-fg mt-8 animate-fade-in-up">
            Every screen
            <span className="block text-fg/30">deserves perfection.</span>
          </h1>

          <p className="text-lg sm:text-xl text-fg-secondary max-w-xl mx-auto mt-8 leading-relaxed animate-fade-in-up">
            A growing library of hand-picked and AI-crafted wallpapers for every device.
            Download in 4K, absolutely free.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mt-12 animate-fade-in-up">
            <Link href="/explore" className="btn-primary px-8 py-4 text-base group">
              Explore Wallpapers
              <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link href="/ai-gallery" className="btn-ghost px-8 py-4 text-base">
              <Sparkles size={17} strokeWidth={1.75} />
              AI Gallery
            </Link>
          </div>

          {/* Stats — quiet, no container */}
          <div className="mt-20 flex items-center justify-center animate-fade-in-up">
            <div className="flex items-center divide-x divide-line">
              {STATS.map((s) => (
                <div key={s.key} className="px-6 sm:px-10">
                  <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-fg">
                    {formatNumber(data.stats[s.key])}
                  </p>
                  <p className="eyebrow mt-1.5 text-fg-muted">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Featured wallpaper — the visual anchor ───────── */}
      {heroWallpaper && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-16 relative z-10 pb-28">
          <Reveal>
            <Link href={`/wallpaper/${heroWallpaper.slug}`} className="block group">
              <div className="relative h-[62vh] min-h-[400px] max-h-[620px] rounded-hero overflow-hidden border border-line">
                <ResponsiveWallpaperImage
                  wallpaper={heroWallpaper}
                  variant="detail"
                  priority
                  className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

                <div className="absolute bottom-0 left-0 right-0 p-8 sm:p-12">
                  <div className="flex items-center gap-2.5 mb-4">
                    {heroWallpaper.isAiGenerated && (
                      <Badge variant="default">
                        <Sparkles size={12} />
                        AI Generated
                      </Badge>
                    )}
                    <Badge variant="outline">Featured</Badge>
                  </div>
                  <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-fg mb-3">
                    {heroWallpaper.title}
                  </h2>
                  <div className="flex items-center gap-6 text-sm text-fg-secondary/80">
                    <span className="flex items-center gap-2"><Eye size={15} /> {formatNumber(heroWallpaper.views)} views</span>
                    <span className="flex items-center gap-2"><Download size={15} /> {formatNumber(heroWallpaper.downloads)} downloads</span>
                    <span className="flex items-center gap-2"><Heart size={15} /> {formatNumber(heroWallpaper.likes)} likes</span>
                  </div>
                </div>

                <div className="absolute top-8 right-8 px-5 py-2.5 rounded-full bg-white/10 backdrop-blur-md text-sm text-fg flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  View wallpaper
                  <ArrowRight size={15} />
                </div>
              </div>
            </Link>
          </Reveal>
        </section>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* ── Your wallpapers (static preview) ───────────── */}
        {data.previewWallpapers.length > 0 && (
          <section className="py-24">
            <Reveal>
              <SectionHeader
                eyebrow="Preview"
                title="Your wallpapers"
                description="The 4 wallpapers you uploaded — exactly how they'll appear on the site."
              />
            </Reveal>
            <Reveal>
              <WallpaperGrid wallpapers={data.previewWallpapers} />
            </Reveal>
          </section>
        )}

        {/* ── Categories ─────────────────────────────────── */}
        {data.categories.length > 0 && (
          <section className="py-24">
            <Reveal>
              <SectionHeader
                eyebrow="Browse"
                title="Explore by category"
                description="Find a mood, a style, a world — start with a theme."
                href="/categories"
                linkLabel="All categories"
              />
            </Reveal>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {data.categories.map((cat, i) => (
                <Reveal key={cat.id} delay={i * 40}>
                  <Link
                    href={`/search?q=${cat.slug}`}
                    className="group flex flex-col items-center justify-center text-center rounded-panel bg-surface border border-line p-7 card-hover hover:border-line-strong"
                  >
                    <div className="text-3xl mb-4 group-hover:scale-110 transition-transform duration-300">{cat.icon || "🖼️"}</div>
                    <p className="text-sm font-medium text-fg">{cat.name}</p>
                    <p className="spec mt-1.5 text-fg-muted">{cat.wallpaperCount}</p>
                  </Link>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* ── Trending ───────────────────────────────────── */}
        {data.trending.length > 0 && (
          <section className="py-24">
            <Reveal>
              <SectionHeader
                eyebrow="Trending"
                title="Loved right now"
                description="The wallpapers everyone is downloading this week."
                href="/explore?sort=trending"
                linkLabel="See more"
              />
            </Reveal>
            <WallpaperGrid wallpapers={data.trending} />
          </section>
        )}

        {/* ── New arrivals ───────────────────────────────── */}
        {data.newest.length > 0 && (
          <section className="py-24">
            <Reveal>
              <SectionHeader
                eyebrow="New"
                title="Fresh arrivals"
                description="Just added to the library — be the first to download."
                href="/explore?sort=latest"
                linkLabel="See more"
              />
            </Reveal>
            <WallpaperGrid wallpapers={data.newest} />
          </section>
        )}

        {/* ── AI generated ───────────────────────────────── */}
        {data.aiWallpapers.length > 0 && (
          <section className="py-24">
            <Reveal>
              <div className="relative rounded-hero glass overflow-hidden p-8 sm:p-14">
                <div className="absolute -top-24 right-0 w-[480px] h-[480px] bg-accent/[0.05] rounded-full blur-[120px]" />
                <div className="relative z-10">
                  <SectionHeader
                    eyebrow="AI Gallery"
                    title="Made by the engine"
                    description="Fresh, original art generated daily — no two alike."
                    href="/ai-gallery"
                    linkLabel="Open AI Gallery"
                  />
                  <WallpaperGrid wallpapers={data.aiWallpapers} />
                </div>
              </div>
            </Reveal>
          </section>
        )}

        {/* ── Featured collections ───────────────────────── */}
        {data.collections.length > 0 && (
          <section className="py-24">
            <Reveal>
              <SectionHeader
                eyebrow="Collections"
                title="Curated sets"
                description="Wallpapers grouped into stories and themes."
                href="/collections"
                linkLabel="All collections"
              />
            </Reveal>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.collections.map((col, i) => (
                <Reveal key={col.id} delay={i * 60}>
                  <Link
                    href={`/collections/${col.slug}`}
                    className="group relative h-64 rounded-hero overflow-hidden border border-line card-hover"
                  >
                    {col.coverImage ? (
                      <Image src={col.coverImage} alt={col.name} fill className="object-cover transition-transform duration-[900ms] group-hover:scale-105" />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-raised to-overlay" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-6">
                      <h3 className="text-xl font-semibold tracking-tight text-fg mb-1">{col.name}</h3>
                      <p className="text-sm text-fg-secondary line-clamp-1">{col.description}</p>
                      <p className="spec mt-2 text-fg-muted">{col.wallpaperCount} wallpapers</p>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* ── Why ────────────────────────────────────────── */}
        <section className="py-24">
          <Reveal>
            <div className="text-center mb-16">
              <p className="eyebrow mb-3">Why WallpaperMart</p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-fg">
                Built for people who care<br className="hidden sm:block" /> about their home screen.
              </h2>
            </div>
          </Reveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: <Zap size={20} />, title: "Lightning fast", desc: "CDN-optimized delivery for instant downloads, everywhere." },
              { icon: <Shield size={20} />, title: "No watermarks", desc: "Every wallpaper is genuinely free to use." },
              { icon: <Smartphone size={20} />, title: "Every device", desc: "Desktop, phone, tablet, ultrawide — or custom sizes." },
              { icon: <Sparkles size={20} />, title: "AI powered", desc: "New original art generated every single day." },
            ].map((feature, i) => (
              <Reveal key={feature.title} delay={i * 60}>
                <div className="rounded-panel bg-surface border border-line p-8 card-hover group">
                  <div className="w-11 h-11 rounded-xl bg-white/5 border border-line flex items-center justify-center text-fg mb-5 group-hover:scale-110 transition-transform duration-300">
                    {feature.icon}
                  </div>
                  <h3 className="text-base font-semibold tracking-tight text-fg mb-2">{feature.title}</h3>
                  <p className="text-sm text-fg-secondary leading-relaxed">{feature.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ── CTA ────────────────────────────────────────── */}
        <section className="py-24">
          <Reveal>
            <div className="rounded-hero bg-surface border border-line text-center relative overflow-hidden px-8 py-20 sm:py-28">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[320px] bg-accent/[0.07] rounded-full blur-[120px]" />
              <div className="relative z-10 max-w-2xl mx-auto">
                <p className="eyebrow mb-4">All resolutions</p>
                <h2 className="display text-3xl sm:text-5xl text-fg mb-6">
                  Your next wallpaper<br className="hidden sm:block" />
                  <span className="text-fg/30">is already here.</span>
                </h2>
                <p className="text-fg-secondary max-w-md mx-auto mb-10 text-lg">
                  720p · 1080p · 1440p · 4K · 5K · Ultrawide · iPhone · Android · Tablet
                </p>
                <Link href="/explore" className="btn-primary px-9 py-4 text-base group">
                  Start browsing
                  <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </div>

      <Footer />
    </div>
  );
}
