"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import { useToast } from "@/components/Toast";
import {
  Settings,
  User,
  Shield,
  Camera,
  Save,
  Loader2,
  Check,
  LogOut,
  Trash2,
  Mail,
  KeyRound,
  ImageIcon,
  Upload,
} from "lucide-react";

type ImageKind = "avatar" | "cover";

const settingsSections = [
  { id: "profile", label: "Edit Profile", icon: <User size={18} />, desc: "Photo, cover, and bio" },
  { id: "account", label: "Account", icon: <Shield size={18} />, desc: "Email, password, and account deletion" },
];

export default function SettingsPage() {
  const { user, loading: authLoading, logout, refreshUser } = useAuth();
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState("profile");
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [imageBusy, setImageBusy] = useState<ImageKind | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMessage, setEmailMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loading = authLoading;

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) {
      // Sync the editable fields once the authenticated user arrives.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDisplayName(user.displayName || "");
      setBio(user.bio || "");
      setEmail(user.email || "");
    }
  }, [user, authLoading, router]);

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    setProfileError(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, bio }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setProfileError(data.error || "Failed to save profile");
      } else {
        await refreshUser();
        setProfileSaved(true);
        setTimeout(() => setProfileSaved(false), 2000);
      }
    } catch {
      setProfileError("Connection error. Please try again.");
    }
    setSavingProfile(false);
  };

  const uploadImage = async (kind: ImageKind, file: File) => {
    setImageBusy(kind);
    setImageError(null);
    try {
      const form = new FormData();
      form.append("kind", kind);
      form.append("file", file);
      const res = await fetch("/api/users/me/image", {
        method: "POST",
        body: form,
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setImageError(data.error || "Upload failed");
      } else {
        await refreshUser();
      }
    } catch {
      setImageError("Connection error. Please try again.");
    }
    setImageBusy(null);
  };

  const removeImage = async (kind: ImageKind) => {
    setImageBusy(kind);
    setImageError(null);
    try {
      const res = await fetch(`/api/users/me/image?kind=${kind}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setImageError(data.error || "Failed to remove image");
      } else {
        await refreshUser();
      }
    } catch {
      setImageError("Connection error. Please try again.");
    }
    setImageBusy(null);
  };

  const handleEmailChange = async () => {
    setEmailBusy(true);
    setEmailMessage(null);
    try {
      const res = await fetch("/api/auth/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: emailPassword, newEmail: email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setEmailMessage({ ok: true, text: "Email address updated" });
        setEmailPassword("");
        await refreshUser();
      } else {
        setEmailMessage({ ok: false, text: data.error || "Failed to update email" });
      }
    } catch {
      setEmailMessage({ ok: false, text: "Connection error. Please try again." });
    }
    setEmailBusy(false);
  };

  const handlePasswordChange = async () => {
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ ok: false, text: "New passwords do not match" });
      return;
    }
    setPasswordBusy(true);
    setPasswordMessage(null);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setPasswordMessage({ ok: true, text: "Password updated" });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setPasswordMessage({ ok: false, text: data.error || "Failed to change password" });
      }
    } catch {
      setPasswordMessage({ ok: false, text: "Connection error. Please try again." });
    }
    setPasswordBusy(false);
  };

  const handleDeleteAccount = async () => {
    setDeleteBusy(true);
    try {
      const res = await fetch("/api/auth/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
        credentials: "include",
      });
      if (res.ok) {
        window.location.href = "/";
        return;
      }
      const data = await res.json().catch(() => ({}));
      toast("error", data.error || "Failed to delete account");
      setDeleteBusy(false);
    } catch {
      toast("error", "Connection error. Please try again.");
      setDeleteBusy(false);
    }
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

        {imageError && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-400">
            {imageError}
          </div>
        )}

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
                    <p className="text-sm text-slate-500">Your photo, cover, and bio — visible to everyone</p>
                  </div>

                  {/* Avatar */}
                  <div className="flex items-center gap-6">
                    <div className="relative">
                      <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-neon-blue to-neon-purple p-0.5">
                        <div className="w-full h-full rounded-xl bg-dark-900 overflow-hidden flex items-center justify-center text-3xl font-bold text-white">
                          {user?.avatar ? (
                            <Image src={user.avatar} alt="Profile photo" width={96} height={96} className="w-full h-full object-cover" />
                          ) : (
                            (user?.displayName || user?.username || "U")[0].toUpperCase()
                          )}
                        </div>
                      </div>
                      {imageBusy === "avatar" && (
                        <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-lg bg-neon-blue flex items-center justify-center text-white">
                          <Loader2 size={14} className="animate-spin" />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-sm text-white font-medium mb-1">Profile Photo</p>
                      <p className="text-xs text-slate-500 mb-2">JPG, PNG or WebP. Max 5MB.</p>
                      <div className="flex gap-3">
                        <button
                          onClick={() => avatarInputRef.current?.click()}
                          disabled={imageBusy === "avatar"}
                          className="inline-flex items-center gap-1.5 text-xs text-neon-blue hover:underline disabled:opacity-50"
                        >
                          <Camera size={13} /> Change photo
                        </button>
                        {user?.avatar && (
                          <button
                            onClick={() => removeImage("avatar")}
                            disabled={imageBusy === "avatar"}
                            className="text-xs text-slate-400 hover:text-red-400 hover:underline disabled:opacity-50"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) uploadImage("avatar", file);
                          e.target.value = "";
                        }}
                      />
                    </div>
                  </div>

                  {/* Cover */}
                  <div className="flex items-center gap-6">
                    <div className="relative w-40 h-20 rounded-xl overflow-hidden bg-dark-800 flex items-center justify-center">
                      {user?.coverImage ? (
                        <Image src={user.coverImage} alt="Cover photo" fill sizes="160px" className="object-cover" />
                      ) : (
                        <ImageIcon size={20} className="text-slate-600" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm text-white font-medium mb-1">Cover Image</p>
                      <p className="text-xs text-slate-500 mb-2">JPG, PNG or WebP. Max 10MB.</p>
                      <div className="flex gap-3">
                        <button
                          onClick={() => coverInputRef.current?.click()}
                          disabled={imageBusy === "cover"}
                          className="inline-flex items-center gap-1.5 text-xs text-neon-blue hover:underline disabled:opacity-50"
                        >
                          <Upload size={13} /> {user?.coverImage ? "Change cover" : "Upload cover"}
                        </button>
                        {user?.coverImage && (
                          <button
                            onClick={() => removeImage("cover")}
                            disabled={imageBusy === "cover"}
                            className="text-xs text-slate-400 hover:text-red-400 hover:underline disabled:opacity-50"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        ref={coverInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) uploadImage("cover", file);
                          e.target.value = "";
                        }}
                      />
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
                        maxLength={150}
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

                  {profileError && (
                    <p className="text-sm text-red-400">{profileError}</p>
                  )}

                  {/* Save button */}
                  <div className="flex justify-end">
                    <button
                      onClick={handleSaveProfile}
                      disabled={savingProfile}
                      className="btn-primary px-6 py-2.5 rounded-xl text-white font-medium flex items-center gap-2 disabled:opacity-50"
                    >
                      {savingProfile ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : profileSaved ? (
                        <Check size={16} />
                      ) : (
                        <Save size={16} />
                      )}
                      {savingProfile ? "Saving..." : profileSaved ? "Saved!" : "Save Changes"}
                    </button>
                  </div>
                </div>
              )}

              {/* Account Section */}
              {activeSection === "account" && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-lg font-semibold text-white mb-1">Account Settings</h2>
                    <p className="text-sm text-slate-500">Email, password, and account security</p>
                  </div>

                  {/* Email */}
                  <div className="space-y-3">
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
                      <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">Current Password</label>
                      <input
                        type="password"
                        value={emailPassword}
                        onChange={(e) => setEmailPassword(e.target.value)}
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition"
                        placeholder="Enter your current password"
                      />
                    </div>
                    {emailMessage && (
                      <p className={`text-sm ${emailMessage.ok ? "text-green-400" : "text-red-400"}`}>
                        {emailMessage.text}
                      </p>
                    )}
                    <button
                      onClick={handleEmailChange}
                      disabled={emailBusy || !emailPassword || !email}
                      className="btn-primary px-5 py-2.5 rounded-xl text-white font-medium flex items-center gap-2 disabled:opacity-50"
                    >
                      {emailBusy ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
                      {emailBusy ? "Updating..." : "Update Email"}
                    </button>
                  </div>

                  {/* Password */}
                  <div className="border-t border-white/5 pt-6 space-y-3">
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                      <KeyRound size={15} className="text-neon-blue" /> Change Password
                    </h3>
                    <div>
                      <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">Current Password</label>
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition"
                        placeholder="Current password"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">New Password</label>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition"
                          placeholder="At least 12 characters"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">Confirm New Password</label>
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition"
                          placeholder="Repeat new password"
                        />
                      </div>
                    </div>
                    {passwordMessage && (
                      <p className={`text-sm ${passwordMessage.ok ? "text-green-400" : "text-red-400"}`}>
                        {passwordMessage.text}
                      </p>
                    )}
                    <button
                      onClick={handlePasswordChange}
                      disabled={passwordBusy || !currentPassword || !newPassword || !confirmPassword}
                      className="btn-primary px-5 py-2.5 rounded-xl text-white font-medium flex items-center gap-2 disabled:opacity-50"
                    >
                      {passwordBusy ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
                      {passwordBusy ? "Updating..." : "Change Password"}
                    </button>
                  </div>

                  {/* Danger Zone */}
                  <div className="border-t border-white/5 pt-6 space-y-3">
                    <h3 className="text-sm font-semibold text-red-400">Danger Zone</h3>
                    <p className="text-xs text-slate-500">
                      Permanently delete your account, wallpapers, collections, and all associated data. This cannot be undone.
                    </p>
                    <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                      <div className="flex-1">
                        <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block">Enter Password to Confirm</label>
                        <input
                          type="password"
                          value={deletePassword}
                          onChange={(e) => setDeletePassword(e.target.value)}
                          className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition"
                          placeholder="Your password"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none pb-1">
                        <input
                          type="checkbox"
                          checked={deleteConfirm}
                          onChange={(e) => setDeleteConfirm(e.target.checked)}
                          className="accent-red-500"
                        />
                        I understand this is permanent
                      </label>
                    </div>
                    <button
                      onClick={handleDeleteAccount}
                      disabled={deleteBusy || !deleteConfirm || !deletePassword}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/30 text-sm text-red-400 hover:bg-red-500/10 transition disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {deleteBusy ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                      {deleteBusy ? "Deleting..." : "Delete Account"}
                    </button>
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
