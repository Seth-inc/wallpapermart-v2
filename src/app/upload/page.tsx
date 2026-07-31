"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/components/AuthProvider";
import {
  Upload,
  Image as ImageIcon,
  X,
  Check,
  AlertCircle,
  Sparkles,
  Tag,
  Palette,
  FileImage,
  Loader2,
} from "lucide-react";

const CATEGORIES = [
  "Abstract", "Nature", "Cities", "Space", "Dark", "Minimalist", 
  "Anime", "Gaming", "Cars", "Cyberpunk", "AMOLED", "Seasonal"
];

export default function UploadPage() {
  const { user, loading: authLoading } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [isAi, setIsAi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ title: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const loading = authLoading;

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFile = (f: File) => {
    if (!f.type.startsWith("image/")) {
      setError("Please upload an image file (PNG, JPG, or WebP)");
      return;
    }
    setFile(f);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(f);
  };

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (tag && !tags.includes(tag) && tags.length < 10) {
      setTags([...tags, tag]);
      setTagInput("");
    }
  };

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const getImageDimensions = (file: File): Promise<{ width: number; height: number }> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => reject(new Error("Failed to read image dimensions"));
      img.src = URL.createObjectURL(file);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title || !category) {
      setError("Please fill in all required fields");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const dimensions = await getImageDimensions(file);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title);
      formData.append("description", description);
      formData.append("category", category);
      formData.append("tags", tags.join(","));
      formData.append("isAiGenerated", String(isAi));
      formData.append("width", String(dimensions.width));
      formData.append("height", String(dimensions.height));

      const res = await fetch("/api/wallpapers", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Upload failed (${res.status})`);
      }

      const wallpaper = await res.json();
      // Wallpapers are moderated before they appear publicly, so we show a
      // confirmation screen instead of navigating to the (pending) detail page.
      setSubmitted({ title: wallpaper.title || title });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    }
    setUploading(false);
  };

  if (loading) {
    return (
      <AppLayout showFooter={false}>
        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="animate-pulse h-8 bg-dark-800 rounded w-1/3" />
        </div>
      </AppLayout>
    );
  }

  if (submitted) {
    return (
      <AppLayout showFooter={false}>
        <div className="max-w-lg mx-auto px-4 py-16">
          <div className="glass rounded-2xl p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6">
              <Check size={32} className="text-green-400" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Upload Submitted!</h1>
            <p className="text-slate-400 text-sm mb-2">
              <span className="text-white font-medium">“{submitted.title}”</span> is now in our moderation queue.
            </p>
            <p className="text-slate-500 text-sm mb-8">
              Every wallpaper is reviewed before publishing — typically within 24 hours. You&apos;ll be notified here when it goes live.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => router.push("/explore")}
                className="btn-primary px-6 py-3 rounded-xl text-white font-medium"
              >
                Explore Wallpapers
              </button>
              <button
                onClick={() => {
                  setSubmitted(null);
                  setFile(null);
                  setPreview(null);
                  setTitle("");
                  setDescription("");
                  setCategory("");
                  setTags([]);
                  setTagInput("");
                  setIsAi(false);
                }}
                className="px-6 py-3 rounded-xl bg-white/5 text-slate-300 hover:text-white hover:bg-white/10 transition font-medium"
              >
                Upload Another
              </button>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout showFooter={false}>
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
            <Upload size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Upload Wallpaper</h1>
            <p className="text-sm text-slate-500">Share your creation with the community</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* File Upload */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`relative rounded-2xl border-2 border-dashed transition-all ${
              dragActive
                ? "border-neon-blue bg-neon-blue/5"
                : preview
                ? "border-green-500/50 bg-green-500/5"
                : "border-white/10 hover:border-white/20"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              className="hidden"
            />

            {preview ? (
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- local data-URL preview; next/image cannot optimize data URLs */}
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full max-h-96 object-contain rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setPreview(null);
                  }}
                  className="absolute top-4 right-4 p-2 rounded-xl bg-black/50 backdrop-blur-sm text-white hover:bg-black/70 transition"
                >
                  <X size={18} />
                </button>
                <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded-lg bg-green-500/80 backdrop-blur-sm text-white text-xs font-medium flex items-center gap-1.5">
                  <Check size={12} />
                  Image selected
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full p-12 text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4">
                  <ImageIcon size={28} className="text-slate-500" />
                </div>
                <p className="text-white font-medium mb-1">Drop your image here or click to browse</p>
                <p className="text-sm text-slate-500">PNG, JPG up to 20MB • Minimum 1920×1080 recommended</p>
              </button>
            )}
          </div>

          {/* Title */}
          <div>
            <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block font-medium">
              Title <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition"
              placeholder="Give your wallpaper a catchy title"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block font-medium">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={500}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition resize-none"
              placeholder="Describe your wallpaper (optional)"
            />
          </div>

          {/* Category */}
          <div>
            <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block font-medium">
              Category <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                    category === cat
                      ? "bg-gradient-to-r from-neon-blue to-neon-purple text-white"
                      : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white border border-white/5"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block font-medium flex items-center gap-2">
              <Tag size={12} />
              Tags
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1.5 rounded-lg bg-white/5 text-sm text-slate-300 flex items-center gap-1.5"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="text-slate-500 hover:text-red-400 transition"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                className="flex-1 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon-blue/50 transition"
                placeholder="Add a tag"
              />
              <button
                type="button"
                onClick={addTag}
                className="px-4 py-2.5 rounded-xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition"
              >
                Add
              </button>
            </div>
            <p className="text-[10px] text-slate-600 mt-1">{tags.length}/10 tags</p>
          </div>

          {/* AI Generated toggle */}
          <div className="flex items-center justify-between p-4 bg-white/3 rounded-xl">
            <div className="flex items-center gap-3">
              <Sparkles size={18} className="text-neon-purple" />
              <div>
                <p className="text-sm font-medium text-white">AI Generated</p>
                <p className="text-xs text-slate-500">Mark if this wallpaper was created by AI</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsAi(!isAi)}
              className={`relative w-12 h-6 rounded-full transition ${
                isAi ? "bg-neon-purple" : "bg-white/10"
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                  isAi ? "left-7" : "left-1"
                }`}
              />
            </button>
          </div>

          {/* Guidelines */}
          <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="text-yellow-400 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="text-yellow-400 font-medium mb-1">Upload Guidelines</p>
                <ul className="text-yellow-400/70 text-xs space-y-1">
                  <li>• Only upload content you have rights to share</li>
                  <li>• No NSFW, violent, or copyrighted content</li>
                  <li>• Wallpapers are reviewed before publishing</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20">
              <div className="flex items-start gap-3">
                <AlertCircle size={18} className="text-red-400 shrink-0 mt-0.5" />
                <p className="text-sm text-red-400">{error}</p>
              </div>
            </div>
          )}

          {/* Submit */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-3 rounded-xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !file || !title || !category}
              className="btn-primary px-8 py-3 rounded-xl text-white font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload size={18} />
                  Submit for Review
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
