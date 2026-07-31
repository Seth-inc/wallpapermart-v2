"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { X, Download, Clock, Zap, CheckCircle } from "lucide-react";

interface DownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDownload: () => void;
  wallpaperTitle: string;
  resolution?: string;
  imageUrl?: string;
}

export default function DownloadModal({
  isOpen,
  onClose,
  onDownload,
  wallpaperTitle,
  resolution,
  imageUrl,
}: DownloadModalProps) {
  const [countdown, setCountdown] = useState(5);
  const [phase, setPhase] = useState<"waiting" | "ready">("waiting");

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCountdown(5);
      setPhase("waiting");
    }
  }, [isOpen]);

  // Countdown timer
  useEffect(() => {
    if (!isOpen || phase !== "waiting") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (countdown <= 0) { setPhase("ready"); return; }

    const timer = setTimeout(() => {
      setCountdown((c) => c - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [isOpen, countdown, phase]);

  const handleDownloadClick = useCallback(() => {
    onDownload();
    // Small delay before closing to show success
    setTimeout(() => {
      onClose();
    }, 500);
  }, [onDownload, onClose]);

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

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-sm bg-dark-900 rounded-2xl overflow-hidden shadow-2xl border border-white/10 animate-fade-in-up">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition"
        >
          <X size={16} />
        </button>

        {/* Preview thumbnail */}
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

        {/* Content */}
        <div className="p-6">
          {/* Title */}
          <h3 className="text-base font-semibold text-white mb-1 pr-8 line-clamp-1">
            {wallpaperTitle}
          </h3>
          {resolution && (
            <p className="text-xs text-slate-500 mb-5">{resolution}</p>
          )}

          {/* Ad placeholder */}
          <div className="relative h-[100px] rounded-xl bg-gradient-to-br from-dark-800 to-dark-700 border border-white/5 flex items-center justify-center mb-5">
            <div className="text-center">
              <Zap size={24} className="text-slate-600 mx-auto mb-1" />
              <p className="text-[10px] text-slate-600 uppercase tracking-wider">Sponsored</p>
            </div>
            <span className="absolute top-2 right-2 text-[8px] text-slate-600 bg-white/5 px-1.5 py-0.5 rounded">AD</span>
          </div>

          {/* Download section */}
          {phase === "waiting" ? (
            <div className="text-center">
              {/* Countdown circle */}
              <div className="relative w-20 h-20 mx-auto mb-4">
                <svg className="w-20 h-20 transform -rotate-90">
                  <circle
                    cx="40"
                    cy="40"
                    r="36"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                    className="text-white/10"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="36"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                    className="text-neon-blue"
                    strokeLinecap="round"
                    strokeDasharray={226}
                    strokeDashoffset={226 - (226 * (5 - countdown)) / 5}
                    style={{ transition: "stroke-dashoffset 1s linear" }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-2xl font-bold text-white">{countdown}</span>
                </div>
              </div>
              <p className="text-sm text-slate-400 flex items-center justify-center gap-2">
                <Clock size={14} className="text-slate-500" />
                Preparing your download...
              </p>
            </div>
          ) : (
            <div>
              <button
                onClick={handleDownloadClick}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-neon-blue to-neon-purple text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition shadow-lg shadow-neon-blue/20"
              >
                <Download size={18} />
                Download Now
              </button>
              <p className="text-center text-[10px] text-slate-600 mt-3">
                Free • High Quality • No Watermarks
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
