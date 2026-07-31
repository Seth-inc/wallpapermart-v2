"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { X, Download, Check } from "lucide-react";

interface DownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** URL to the GET download endpoint (variant + format baked in). */
  downloadUrl: string;
  wallpaperTitle: string;
  resolution?: string;
  imageUrl?: string;
  format?: string;
  /** Called after the download is initiated (for optimistic count updates). */
  onDownload?: () => void;
}

/**
 * Download modal. Shows the chosen variant, lets the user confirm the
 * download, then triggers a real download via the GET endpoint (which
 * streams bytes with Content-Disposition). No fake ads, no countdown.
 */
export default function DownloadModal({
  isOpen,
  onClose,
  downloadUrl,
  wallpaperTitle,
  resolution,
  imageUrl,
  format,
  onDownload,
}: DownloadModalProps) {
  const [downloaded, setDownloaded] = useState(false);

  // Close on escape key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleEsc);
      return () => window.removeEventListener("keydown", handleEsc);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDownload = () => {
    setDownloaded(true);
    onDownload?.();
    // Navigate to the download endpoint — the browser saves the file
    // thanks to Content-Disposition.
    window.location.href = downloadUrl;
    setTimeout(() => {
      onClose();
      setDownloaded(false);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-sm bg-dark-900 rounded-2xl overflow-hidden shadow-2xl border border-white/10 animate-fade-in-up">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition"
          aria-label="Close"
        >
          <X size={16} />
        </button>

        {imageUrl && (
          <div className="relative h-32 bg-dark-800 overflow-hidden">
            <Image
              src={imageUrl}
              alt={wallpaperTitle}
              fill
              sizes="384px"
              className="object-cover opacity-60"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-dark-900 to-transparent" />
          </div>
        )}

        <div className="p-6">
          <h3 className="text-base font-semibold text-white mb-1 pr-8 line-clamp-1">
            {wallpaperTitle}
          </h3>
          <div className="flex items-center gap-2 mb-6">
            {resolution && <p className="text-xs text-slate-500">{resolution}</p>}
            {format && (
              <>
                <span className="text-slate-700">•</span>
                <p className="text-xs text-slate-500 uppercase">{format}</p>
              </>
            )}
          </div>

          <button
            onClick={handleDownload}
            disabled={downloaded}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition shadow-lg shadow-neon-blue/20 disabled:opacity-60"
          >
            {downloaded ? <Check size={18} /> : <Download size={18} />}
            {downloaded ? "Download Started" : "Download Now"}
          </button>
          <p className="text-center text-[10px] text-slate-600 mt-3">
            Free • High Quality • No Watermarks
          </p>
        </div>
      </div>
    </div>
  );
}
