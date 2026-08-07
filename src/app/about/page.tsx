import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Sparkles, Shield, Zap, Heart, Monitor, Smartphone, ImageIcon, Download } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="pt-24 pb-8 max-w-4xl mx-auto px-4 sm:px-6">
        {/* Hero */}
        <div className="text-center mb-16">
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-fg mb-4">
            About WallpaperMart
          </h1>
          <p className="text-lg text-fg-secondary max-w-2xl mx-auto">
            The internet&apos;s best free wallpaper platform, where users can discover, create, upload, and download wallpapers for every device.
          </p>
        </div>

        {/* Philosophy */}
        <div className="rounded-panel bg-surface border border-line p-8 mb-8">
          <h2 className="text-2xl font-semibold tracking-tight text-fg mb-4">Core Philosophy</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {[
              "Every screen deserves a perfect wallpaper",
              "No sign-up required to browse or download",
              "Lightning fast",
              "Clean & minimal",
              "Always free",
              "High quality",
              "No watermarks",
              "AI-powered freshness",
              "Community driven",
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2 p-3 rounded-card bg-surface border border-line">
                <div className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                <span className="text-sm text-fg-secondary">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          {[
            { icon: <Sparkles size={24} />, title: "AI Factory", desc: "Our AI engine runs daily, discovering trends, generating wallpapers, and quality-checking everything automatically." },
            { icon: <Shield size={24} />, title: "Quality Control", desc: "Every wallpaper passes through NSFW detection, duplicate checking, and quality scoring before publishing." },
            { icon: <Monitor size={24} />, title: "Every Resolution", desc: "Desktop, phone, tablet, ultrawide, foldable — we generate every resolution you need." },
            { icon: <Heart size={24} />, title: "Community", desc: "Upload wallpapers, follow creators, build collections, and discover community favourites." },
          ].map((feature, i) => (
            <div key={i} className="rounded-panel bg-surface border border-line p-6 card-hover">
              <div className="text-accent mb-4">{feature.icon}</div>
              <h3 className="text-base font-semibold text-fg mb-2">{feature.title}</h3>
              <p className="text-sm text-fg-secondary leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>

        {/* Stats */}
        <div className="rounded-panel bg-surface border border-line p-8 text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-fg mb-6">Built for Scale</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { icon: <ImageIcon size={20} />, label: "Wallpapers", value: "∞" },
              { icon: <Download size={20} />, label: "Downloads", value: "Free" },
              { icon: <Smartphone size={20} />, label: "Devices", value: "All" },
              { icon: <Zap size={20} />, label: "Speed", value: "Fast" },
            ].map((stat, i) => (
              <div key={i} className="p-4">
                <div className="text-accent mx-auto mb-2 flex justify-center">{stat.icon}</div>
                <p className="text-2xl font-bold text-fg">{stat.value}</p>
                <p className="text-xs text-fg-muted">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
