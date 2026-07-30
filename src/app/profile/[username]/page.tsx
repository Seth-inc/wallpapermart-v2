"use client";

import { useState, useEffect, use } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import WallpaperGrid from "@/components/WallpaperGrid";
import {
  User,
  Upload,
  Download,
  Heart,
  Eye,
  Calendar,
  MapPin,
  Link as LinkIcon,
  Settings,
  Share2,
  Check,
  ImageIcon,
  Bookmark,
  Grid3X3,
  Sparkles,
  Award,
  TrendingUp,
  Users,
} from "lucide-react";

interface UserProfile {
  id: number;
  email: string;
  username: string;
  displayName: string | null;
  bio: string | null;
  avatar: string | null;
  isAdmin: boolean;
  totalUploads: number;
  totalDownloads: number;
  createdAt: string;
}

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

export default function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [wallpapers, setWallpapers] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"uploads" | "favorites" | "collections">("uploads");
  const [copied, setCopied] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const profileRes = await fetch(`/api/users/${username}`);
        if (!profileRes.ok) { setProfile(null); setLoading(false); return; }
        const profileData = await profileRes.json();
        setProfile(profileData.user);

        const wpRes = await fetch(`/api/wallpapers?limit=20&creatorId=${profileData.user.id}`);
        const wpData = await wpRes.json();
        setWallpapers(wpData.wallpapers || []);
      } catch (err) { console.error(err); }
      setLoading(false);
    };
    fetchData();
  }, [username]);

  const isOwnProfile = currentUser?.username === username;

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: `${profile?.displayName || profile?.username} on WallpaperMart`, url });
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const stats = [
    { icon: <Upload size={18} />, value: profile?.totalUploads || 0, label: "Uploads", color: "text-blue-400" },
    { icon: <Download size={18} />, value: profile?.totalDownloads || 0, label: "Downloads", color: "text-green-400" },
    { icon: <Heart size={18} />, value: 0, label: "Likes", color: "text-red-400" },
    { icon: <Users size={18} />, value: 0, label: "Followers", color: "text-purple-400" },
  ];

  const tabs = [
    { key: "uploads", label: "Uploads", icon: <ImageIcon size={16} />, count: profile?.totalUploads || 0 },
    { key: "favorites", label: "Favorites", icon: <Heart size={16} />, count: 0 },
    { key: "collections", label: "Collections", icon: <Bookmark size={16} />, count: 0 },
  ];

  if (loading) {
    return (
      <AppLayout showFooter={false}>
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-48 bg-dark-800 rounded-3xl" />
            <div className="flex gap-6">
              <div className="w-32 h-32 bg-dark-800 rounded-2xl -mt-16 ml-6" />
              <div className="flex-1 pt-4 space-y-3">
                <div className="h-6 bg-dark-800 rounded w-1/3" />
                <div className="h-4 bg-dark-800 rounded w-1/4" />
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!profile) {
    return (
      <AppLayout showFooter={false}>
        <div className="max-w-5xl mx-auto px-4 py-20 text-center">
          <div className="w-20 h-20 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-6">
            <User size={40} className="text-slate-600" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">User not found</h1>
          <p className="text-slate-400 mb-6">The user @{username} doesn&apos;t exist or has been removed.</p>
          <Link href="/explore" className="btn-primary px-6 py-3 rounded-xl text-white font-medium inline-block">
            Explore Wallpapers
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout showFooter={false}>
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Cover Image */}
        <div className="relative h-48 sm:h-64 rounded-3xl overflow-hidden bg-gradient-to-br from-neon-blue/20 via-neon-purple/20 to-neon-pink/20">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
          
          {/* Floating elements */}
          <div className="absolute top-6 left-6 w-20 h-20 rounded-full bg-neon-blue/10 blur-2xl" />
          <div className="absolute bottom-6 right-6 w-32 h-32 rounded-full bg-neon-purple/10 blur-3xl" />
          
          {isOwnProfile && (
            <button className="absolute top-4 right-4 px-4 py-2 rounded-xl bg-black/30 backdrop-blur-sm text-white text-sm hover:bg-black/50 transition flex items-center gap-2">
              <ImageIcon size={14} />
              Edit Cover
            </button>
          )}
        </div>

        {/* Profile Header */}
        <div className="relative px-4 sm:px-6">
          {/* Avatar */}
          <div className="absolute -top-16 left-4 sm:left-6">
            <div className="relative">
              <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl bg-gradient-to-br from-neon-blue via-neon-purple to-neon-pink p-1 shadow-2xl shadow-neon-purple/20">
                <div className="w-full h-full rounded-xl bg-dark-900 flex items-center justify-center text-4xl sm:text-5xl font-bold text-white">
                  {(profile.displayName || profile.username)[0].toUpperCase()}
                </div>
              </div>
              {profile.isAdmin && (
                <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-lg bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center shadow-lg">
                  <Award size={16} className="text-white" />
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end pt-4 gap-2">
            {isOwnProfile ? (
              <Link
                href="/settings"
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-white hover:bg-white/10 transition"
              >
                <Settings size={16} />
                Edit Profile
              </Link>
            ) : (
              <>
                <button
                  onClick={() => setIsFollowing(!isFollowing)}
                  className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-medium transition ${
                    isFollowing
                      ? "bg-white/10 text-white border border-white/20"
                      : "btn-primary text-white"
                  }`}
                >
                  {isFollowing ? (
                    <>
                      <Check size={16} />
                      Following
                    </>
                  ) : (
                    <>
                      <Users size={16} />
                      Follow
                    </>
                  )}
                </button>
              </>
            )}
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-slate-400 hover:text-white hover:bg-white/10 transition"
            >
              {copied ? <Check size={16} className="text-green-400" /> : <Share2 size={16} />}
            </button>
          </div>

          {/* Profile Info */}
          <div className="mt-6 sm:mt-4 pt-8 sm:pt-0 sm:pl-40">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                {profile.displayName || profile.username}
              </h1>
              {profile.isAdmin && (
                <span className="px-2 py-0.5 rounded-md bg-neon-blue/20 text-neon-blue text-[10px] font-semibold uppercase tracking-wider">
                  Admin
                </span>
              )}
            </div>
            <p className="text-slate-400 mb-4">@{profile.username}</p>

            {profile.bio && (
              <p className="text-slate-300 mb-4 max-w-xl leading-relaxed">{profile.bio}</p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
              <span className="flex items-center gap-1.5">
                <Calendar size={14} />
                Joined {new Date(profile.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin size={14} />
                Earth
              </span>
              <a href="#" className="flex items-center gap-1.5 text-neon-blue hover:underline">
                <LinkIcon size={14} />
                wallpapermart.com/{profile.username}
              </a>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-3 mt-8">
            {stats.map((stat, i) => (
              <div key={i} className="glass rounded-2xl p-4 text-center group hover:bg-white/5 transition cursor-pointer">
                <div className={`${stat.color} mb-2 flex justify-center group-hover:scale-110 transition-transform`}>
                  {stat.icon}
                </div>
                <p className="text-xl sm:text-2xl font-bold text-white">{stat.value.toLocaleString()}</p>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-10 border-b border-white/5">
          <div className="flex gap-1 px-4">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as typeof activeTab)}
                className={`flex items-center gap-2 px-5 py-4 text-sm font-medium border-b-2 transition ${
                  activeTab === tab.key
                    ? "border-neon-blue text-white"
                    : "border-transparent text-slate-500 hover:text-white"
                }`}
              >
                {tab.icon}
                {tab.label}
                <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                  activeTab === tab.key ? "bg-neon-blue/20 text-neon-blue" : "bg-white/5 text-slate-500"
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="py-8 px-4">
          {activeTab === "uploads" && (
            <>
              {wallpapers.length > 0 ? (
                <WallpaperGrid wallpapers={wallpapers} />
              ) : (
                <div className="text-center py-16">
                  <div className="w-16 h-16 rounded-2xl bg-dark-800 flex items-center justify-center mx-auto mb-4">
                    <Upload size={28} className="text-slate-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">No uploads yet</h3>
                  <p className="text-slate-500 text-sm mb-6">
                    {isOwnProfile ? "Share your first wallpaper with the community" : "This user hasn't uploaded any wallpapers"}
                  </p>
                  {isOwnProfile && (
                    <Link href="/upload" className="btn-primary px-6 py-3 rounded-xl text-white font-medium inline-flex items-center gap-2">
                      <Upload size={18} />
                      Upload Wallpaper
                    </Link>
                  )}
                </div>
              )}
            </>
          )}

          {activeTab === "favorites" && (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-2xl bg-dark-800 flex items-center justify-center mx-auto mb-4">
                <Heart size={28} className="text-slate-600" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">No favorites yet</h3>
              <p className="text-slate-500 text-sm">
                {isOwnProfile ? "Like wallpapers to add them to your favorites" : "This user hasn't liked any wallpapers"}
              </p>
            </div>
          )}

          {activeTab === "collections" && (
            <div className="text-center py-16">
              <div className="w-16 h-16 rounded-2xl bg-dark-800 flex items-center justify-center mx-auto mb-4">
                <Bookmark size={28} className="text-slate-600" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">No collections yet</h3>
              <p className="text-slate-500 text-sm">
                {isOwnProfile ? "Create collections to organize your favorite wallpapers" : "This user hasn't created any collections"}
              </p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
