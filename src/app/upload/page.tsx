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
  Loader2,
} from "lucide-react";

const CATEGORIES = [
  "Abstract", "Nature", "Cities", "Space", "Dark", "Minimalist",
  "Anime", "Gaming", "Cars", "Cyberpunk", "AMOLED", "Seasonal",
];

const labelClass = "text-[11px] font-mono uppercase tracking-[0.16em] text-fg-muted mb-1.5 block font-medium";
const inputClass =
  "w-full px-4 py-3 rounded-card bg-raised border border-line-strong text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:border-accent/50 transition";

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
          <div className="animate-pulse h-8 bg-raised rounded w-1/3" />
        </div>
      </AppLayout>
    );
  }

  if (submitted) {
    return (
      <AppLayout showFooter={false}>
        <div className="max-w-lg mx-auto px-4 py-16">
          <div className="glass rounded-panel p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-6">
              <Check size={32} className="text-success" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-fg mb-2">Upload Submitted!</h1>
            <p className="text-fg-secondary text-sm mb-2">
              <span className="text-fg font-medium">“{submitted.title}”</span> is now in our moderation queue.
            </p>
            <p className="text-fg-muted text-sm mb-8">
              Every wallpaper is reviewed before publishing — typically within 24 hours. You&apos;ll be notified here when it goes live.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => router.push("/explore")}
                className="btn-primary px-6 py-3 rounded-full text-white font-medium"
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
                className="px-6 py-3 rounded-full bg-raised border border-line-strong text-fg-secondary hover:bg-overlay transition font-medium"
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
          <div className="w-12 h-12 rounded-card bg-gradient-to-br from-success/25 to-accent-dim/15 flex items-center justify-center">
            <Upload size={24} className="text-success" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-fg">Upload Wallpaper</h1>
            <p className="text-sm text-fg-muted">Share your creation with the community</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* File Upload */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`relative rounded-panel border-2 border-dashed transition-all ${
              dragActive
                ? "border-accent/50 bg-accent/[0.04]"
                : preview
                ? "border-success/50 bg-success/5"
                : "border-line-strong hover:border-accent/40"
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
                  className="w-full max-h-96 object-contain rounded-card"
                />
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setPreview(null);
                  }}
                  className="absolute top-4 right-4 p-2 rounded-card bg-black/50 backdrop-blur-sm text-white hover:bg-black/70 transition"
                >
                  <X size={18} />
                </button>
                <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded-lg bg-success/80 backdrop-blur-sm text-white text-xs font-medium flex items-center gap-1.5">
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
                <div className="w-16 h-16 rounded-card bg-raised flex items-center justify-center mx-auto mb-4">
                  <ImageIcon size={28} className="text-fg-muted" />
                </div>
                <p className="text-fg font-medium mb-1">Drop your image here or click to browse</p>
                <p className="text-sm text-fg-muted">PNG, JPG up to 20MB • Minimum 1920×1080 recommended</p>
              </button>
            )}
          </div>

          {/* Title */}
          <div>
            <label className={labelClass}>
              Title <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              className={inputClass}
              placeholder="Give your wallpaper a catchy title"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className={labelClass}>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={500}
              className={`${inputClass} resize-none`}
              placeholder="Describe your wallpaper (optional)"
            />
          </div>

          {/* Category */}
          <div>
            <label className={labelClass}>
              Category <span className="text-danger">*</span>
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={category === cat}
                  className={`px-4 py-2.5 rounded-card text-sm font-medium transition ${
                    category === cat
                      ? "bg-fg text-[#0a0a0b]"
                      : "bg-raised text-fg-muted hover:text-fg hover:bg-overlay border border-line"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className={`${labelClass} flex items-center gap-2`}>
              <Tag size={12} />
              Tags
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1.5 rounded-card bg-raised text-sm text-fg-secondary flex items-center gap-1.5"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="text-fg-muted hover:text-danger transition"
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
                className={`${inputClass} flex-1`}
                placeholder="Add a tag"
              />
              <button
                type="button"
                onClick={addTag}
                className="px-4 py-2.5 rounded-card bg-raised text-fg-muted hover:text-fg hover:bg-overlay transition"
              >
                Add
              </button>
            </div>
            <p className="text-[10px] text-fg-faint mt-1">{tags.length}/10 tags</p>
          </div>

          {/* AI Generated toggle */}
          <div className="flex items-center justify-between p-4 bg-surface rounded-card border border-line">
            <div className="flex items-center gap-3">
              <Sparkles size={18} className="text-accent" />
              <div>
                <p className="text-sm font-medium text-fg">AI Generated</p>
                <p className="text-xs text-fg-muted">Mark if this wallpaper was created by AI</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isAi}
              onClick={() => setIsAi(!isAi)}
              className={`relative w-12 h-6 rounded-full transition ${
                isAi ? "bg-accent/60" : "bg-white/10"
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
          <div className="p-4 rounded-card bg-warning/10 border border-warning/25">
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="text-warning shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="text-warning font-medium mb-1">Upload Guidelines</p>
                <ul className="text-warning/70 text-xs space-y-1">
                  <li>• Only upload content you have rights to share</li>
                  <li>• No NSFW, violent, or copyrighted content</li>
                  <li>• Wallpapers are reviewed before publishing</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div className="p-4 rounded-card bg-danger/10 border border-danger/25">
              <div className="flex items-start gap-3">
                <AlertCircle size={18} className="text-danger shrink-0 mt-0.5" />
                <p className="text-sm text-danger">{error}</p>
              </div>
            </div>
          )}

          {/* Submit */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-3 rounded-full bg-raised border border-line-strong text-fg-secondary hover:bg-overlay transition font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !file || !title || !category}
              className="btn-primary px-8 py-3 rounded-full text-white font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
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
