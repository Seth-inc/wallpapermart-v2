"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import {
  Settings,
  User,
  Bell,
  Shield,
  Palette,
  Globe,
  Lock,
  Mail,
  Camera,
  Save,
  Loader2,
  Check,
  ChevronRight,
  LogOut,
  Trash2,
} from "lucide-react";

const settingsSections = [
  { id: "profile", label: "Edit Profile", icon: <User size={18} />, desc: "Update your profile information" },
  { id: "account", label: "Account", icon: <Shield size={18} />, desc: "Manage your account settings" },
  { id: "notifications", label: "Notifications", icon: <Bell size={18} />, desc: "Configure notification preferences" },
  { id: "appearance", label: "Appearance", icon: <Palette size={18} />, desc: "Customize the look and feel" },
  { id: "privacy", label: "Privacy", icon: <Lock size={18} />, desc: "Control your privacy settings" },
];

export default function SettingsPage() {
  const { user, loading: authLoading, logout, refreshUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeSection, setActiveSection] = useState("profile");
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [email, setEmail] = useState("");
  const loading = authLoading;

  useEffect(() => {
    if (!authLoading && !user) { router.push("/login"); return; }
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDisplayName(user.displayName || "");
      setBio(user.bio || "");
      setEmail(user.email || "");
    }
  }, [user, authLoading, router]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, bio }),
      });
      if (res.ok) {
        await refreshUser();
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } catch {
      // ignore
    }
    setSaving(false);
  };

  const handleLogout = async () => {
    await logout();
    window.location.href = "/";
  };

  if (loading) {
    return (
      <AppLayout showFooter={false}>
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-dark-800 rounded w-1/4" />
            <div className="h-64 bg-dark-800 rounded-2xl" />
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout showFooter={false}>
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center">
            <Settings size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Settings</h1>
            <p className="text-sm text-slate-500">Manage your account and preferences</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <nav className="glass rounded-2xl p-2 space-y-1">
              {settingsSections.map((section) => (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition ${
                    activeSection === section.id
                      ? "bg-gradient-to-r from-neon-blue/20 to-neon-purple/10 text-white"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <span className={activeSection === section.id ? "text-neon-blue" : ""}>
                    {section.icon}
                  </span>
                  <span className="text-sm font-medium">{section.label}</span>
                </button>
              ))}

              <div className="border-t border-white/5 my-2" />

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left text-red-400 hover:bg-red-500/10 transition"
              >
                <LogOut size={18} />
                <span className="text-sm font-medium">Sign Out</span>
              </button>
            </nav>
          </div>

          {/* Content */}
          <div className="lg:col-span-3">
            <div className="glass rounded-2xl p-6">
              {/* Profile Section */}
              {activeSection === "profile" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold text-white mb-1">Edit Profile</h2>
                    <p className="text-sm text-slate-500">Update your profile information visible to others</p>
                  </div>

                  {/* Avatar */}
                  <div className="flex items-center gap-6">
                    <div className="relative">
                      <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-neon-blue to-neon-purple p-0.5">
                        <div className="w-full h-full rounded-xl bg-dark-900 flex items-center justify-center text-3xl font-bold text-white">
                          {(user?.displayName || user?.username || "U")[0].toUpperCase()}
                        </div>
                      </div>
                      <button className="absolute -bottom-2 -right-2 w-8 h-8 rounded-lg bg-neon-blue flex items-center justify-center text-white hover:bg-neon-blue/80 transition">
                        <Camera size={14} />
                      </button>
                    </div>
                    <div>
                      <p className="text-sm text-white font-medium mb-1">Profile Photo</p>
                      <p className="text-xs text-slate-500 mb-2">JPG, PNG or GIF. Max 2MB.</p>
                      <button className="text-xs text-neon-blue hover:underline">Remove photo</button>
                    </div>
                  </div>

                  {/* Form fields */}
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">Display Name</label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition"
                        placeholder="Your display name"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">Username</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">@</span>
                        <input
                          type="text"
                          value={user?.username || ""}
                          disabled
                          className="w-full pl-10 pr-4 py-3 bg-white/3 border border-white/5 rounded-xl text-sm text-slate-500 cursor-not-allowed"
                        />
                      </div>
                      <p className="text-[10px] text-slate-600 mt-1">Username cannot be changed</p>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">Bio</label>
                      <textarea
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        rows={4}
                        maxLength={160}
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition resize-none"
                        placeholder="Tell us about yourself..."
                      />
                      <p className="text-[10px] text-slate-600 mt-1 text-right">{bio.length}/160</p>
                    </div>
                  </div>

                  {/* Save button */}
                  <div className="flex justify-end">
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="btn-primary px-6 py-2.5 rounded-xl text-white font-medium flex items-center gap-2 disabled:opacity-50"
                    >
                      {saving ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : saved ? (
                        <Check size={16} />
                      ) : (
                        <Save size={16} />
                      )}
                      {saving ? "Saving..." : saved ? "Saved!" : "Save Changes"}
                    </button>
                  </div>
                </div>
              )}

              {/* Account Section */}
              {activeSection === "account" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold text-white mb-1">Account Settings</h2>
                    <p className="text-sm text-slate-500">Manage your account and security</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">Email Address</label>
                      <div className="relative">
                        <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-11 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">Change Password</label>
                      <button className="flex items-center justify-between w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/8 transition">
                        <span>••••••••</span>
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-white/5 pt-6">
                    <h3 className="text-sm font-semibold text-red-400 mb-2">Danger Zone</h3>
                    <p className="text-xs text-slate-500 mb-4">Permanently delete your account and all data</p>
                    <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/30 text-sm text-red-400 hover:bg-red-500/10 transition">
                      <Trash2 size={16} />
                      Delete Account
                    </button>
                  </div>
                </div>
              )}

              {/* Notifications Section */}
              {activeSection === "notifications" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold text-white mb-1">Notification Preferences</h2>
                    <p className="text-sm text-slate-500">Choose what notifications you receive</p>
                  </div>

                  <div className="space-y-4">
                    {[
                      { label: "New followers", desc: "When someone follows you", enabled: true },
                      { label: "Likes on your wallpapers", desc: "When someone likes your uploads", enabled: true },
                      { label: "Download milestones", desc: "When you reach download milestones", enabled: true },
                      { label: "Featured wallpapers", desc: "When your wallpaper is featured", enabled: true },
                      { label: "Comments", desc: "When someone comments on your wallpaper", enabled: false },
                      { label: "Newsletter", desc: "Weekly digest and platform updates", enabled: false },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-white/3 rounded-xl">
                        <div>
                          <p className="text-sm font-medium text-white">{item.label}</p>
                          <p className="text-xs text-slate-500">{item.desc}</p>
                        </div>
                        <button
                          className={`relative w-12 h-6 rounded-full transition ${
                            item.enabled ? "bg-neon-blue" : "bg-white/10"
                          }`}
                        >
                          <span
                            className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                              item.enabled ? "left-7" : "left-1"
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Appearance Section */}
              {activeSection === "appearance" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold text-white mb-1">Appearance</h2>
                    <p className="text-sm text-slate-500">Customize how WallpaperMart looks</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-400 uppercase tracking-wider mb-3 block">Theme</label>
                      <div className="grid grid-cols-3 gap-3">
                        {["Dark", "Light", "System"].map((theme) => (
                          <button
                            key={theme}
                            className={`p-4 rounded-xl border text-sm font-medium transition ${
                              theme === "Dark"
                                ? "border-neon-blue bg-neon-blue/10 text-white"
                                : "border-white/10 text-slate-500 hover:border-white/20"
                            }`}
                          >
                            {theme}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 uppercase tracking-wider mb-3 block">Accent Color</label>
                      <div className="flex gap-3">
                        {["#00d4ff", "#a855f7", "#ec4899", "#22c55e", "#f97316"].map((color) => (
                          <button
                            key={color}
                            className={`w-10 h-10 rounded-xl border-2 transition ${
                              color === "#00d4ff" ? "border-white scale-110" : "border-transparent hover:scale-105"
                            }`}
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Privacy Section */}
              {activeSection === "privacy" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-semibold text-white mb-1">Privacy Settings</h2>
                    <p className="text-sm text-slate-500">Control your privacy and visibility</p>
                  </div>

                  <div className="space-y-4">
                    {[
                      { label: "Public profile", desc: "Allow anyone to see your profile", enabled: true },
                      { label: "Show downloads", desc: "Display download count on your profile", enabled: true },
                      { label: "Show favorites", desc: "Let others see your liked wallpapers", enabled: false },
                      { label: "Allow messages", desc: "Receive direct messages from others", enabled: false },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-white/3 rounded-xl">
                        <div>
                          <p className="text-sm font-medium text-white">{item.label}</p>
                          <p className="text-xs text-slate-500">{item.desc}</p>
                        </div>
                        <button
                          className={`relative w-12 h-6 rounded-full transition ${
                            item.enabled ? "bg-neon-blue" : "bg-white/10"
                          }`}
                        >
                          <span
                            className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                              item.enabled ? "left-7" : "left-1"
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
