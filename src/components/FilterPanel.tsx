"use client";

import { useState } from "react";
import { SlidersHorizontal, Palette, X } from "lucide-react";

/** Filter state shared by the Explore and Search pages. */
export interface FilterState {
  orientation: string; // "" | portrait | landscape | square
  aspect: string; // "" | 16:9 | 9:16 | 4:3 | 3:4 | square | ultrawide
  resolution: string; // "" | 1280 | 1920 | 2560 | 3840
  color: string; // "" | #rrggbb
  aiOnly: boolean;
  creator: string; // creator name search
}

export const EMPTY_FILTERS: FilterState = {
  orientation: "",
  aspect: "",
  resolution: "",
  color: "",
  aiOnly: false,
  creator: "",
};

const ORIENTATIONS = [
  { value: "", label: "Any orientation" },
  { value: "portrait", label: "Portrait" },
  { value: "landscape", label: "Landscape" },
  { value: "square", label: "Square" },
];

const ASPECTS = [
  { value: "", label: "Any aspect" },
  { value: "16:9", label: "16:9" },
  { value: "9:16", label: "9:16" },
  { value: "4:3", label: "4:3" },
  { value: "3:4", label: "3:4" },
  { value: "square", label: "Square" },
  { value: "ultrawide", label: "Ultrawide" },
];

const RESOLUTIONS = [
  { value: "", label: "Any resolution" },
  { value: "1280", label: "HD+ (1280px)" },
  { value: "1920", label: "Full HD+ (1920px)" },
  { value: "2560", label: "QHD+ (2560px)" },
  { value: "3840", label: "4K+ (3840px)" },
];

/** Quantized palette that matches MetadataService's nearest-32 color buckets. */
const COLOR_SWATCHES = [
  { label: "Black", hex: "#000000" },
  { label: "White", hex: "#ffffff" },
  { label: "Gray", hex: "#808080" },
  { label: "Red", hex: "#e00000" },
  { label: "Orange", hex: "#e0a000" },
  { label: "Yellow", hex: "#e0e000" },
  { label: "Green", hex: "#00a000" },
  { label: "Teal", hex: "#00a0a0" },
  { label: "Blue", hex: "#0000e0" },
  { label: "Purple", hex: "#8000e0" },
  { label: "Pink", hex: "#e000a0" },
  { label: "Brown", hex: "#a06000" },
];

const selectClass =
  "w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-neon-blue/50";

interface FilterPanelProps {
  filters: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  /** Show the creator-name input (Search page). */
  showCreator?: boolean;
}

/**
 * Expandable discovery filter panel (orientation, aspect, resolution, color,
 * AI-only, creator). Purely presentational — the parent owns filter state and
 * refetches results on change.
 */
export function FilterPanel({ filters, onChange, showCreator = false }: FilterPanelProps) {
  const [open, setOpen] = useState(false);

  const activeCount =
    (filters.orientation ? 1 : 0) +
    (filters.aspect ? 1 : 0) +
    (filters.resolution ? 1 : 0) +
    (filters.color ? 1 : 0) +
    (filters.aiOnly ? 1 : 0) +
    (filters.creator ? 1 : 0);

  const clearAll = () =>
    onChange({
      orientation: "",
      aspect: "",
      resolution: "",
      color: "",
      aiOnly: false,
      creator: "",
    });

  return (
    <div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition ${
            open || activeCount > 0
              ? "bg-neon-blue/10 text-neon-blue border-neon-blue/30"
              : "bg-white/5 text-slate-400 border-white/10 hover:bg-white/10 hover:text-white"
          }`}
        >
          <SlidersHorizontal size={14} />
          Filters
          {activeCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-neon-blue/20 text-neon-blue text-[9px]">
              {activeCount}
            </span>
          )}
        </button>
        {activeCount > 0 && (
          <button
            onClick={clearAll}
            className="px-2 py-1.5 rounded-lg text-xs text-slate-500 hover:text-white hover:bg-white/5 transition flex items-center gap-1"
          >
            <X size={12} />
            Clear
          </button>
        )}
      </div>

      {open && (
        <div className="glass rounded-xl p-4 mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in-up">
          <div>
            <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">
              Orientation
            </label>
            <select
              value={filters.orientation}
              onChange={(e) => onChange({ orientation: e.target.value })}
              className={selectClass}
            >
              {ORIENTATIONS.map((o) => (
                <option key={o.value} value={o.value} className="bg-dark-900">
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">
              Aspect Ratio
            </label>
            <select
              value={filters.aspect}
              onChange={(e) => onChange({ aspect: e.target.value })}
              className={selectClass}
            >
              {ASPECTS.map((a) => (
                <option key={a.value} value={a.value} className="bg-dark-900">
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">
              Resolution
            </label>
            <select
              value={filters.resolution}
              onChange={(e) => onChange({ resolution: e.target.value })}
              className={selectClass}
            >
              {RESOLUTIONS.map((r) => (
                <option key={r.value} value={r.value} className="bg-dark-900">
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {showCreator ? (
            <div>
              <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">
                Creator
              </label>
              <input
                type="text"
                value={filters.creator}
                onChange={(e) => onChange({ creator: e.target.value })}
                placeholder="Search by creator..."
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-neon-blue/50"
              />
            </div>
          ) : (
            <label className="flex items-end gap-2 pb-2 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={filters.aiOnly}
                onChange={(e) => onChange({ aiOnly: e.target.checked })}
                className="w-4 h-4 rounded border-white/20 bg-white/5 text-neon-purple focus:ring-neon-purple/50"
              />
              <span className="flex items-center gap-1">
                <SparklesDot />
                AI generated only
              </span>
            </label>
          )}

          <div className="sm:col-span-2 lg:col-span-4">
            <label className="flex items-center gap-1.5 text-[10px] text-slate-500 uppercase tracking-wider mb-2">
              <Palette size={12} />
              Dominant Color
            </label>
            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((c) => {
                const selected = filters.color.toLowerCase() === c.hex;
                return (
                  <button
                    key={c.hex}
                    onClick={() => onChange({ color: selected ? "" : c.hex })}
                    aria-label={`Filter by ${c.label}`}
                    title={c.label}
                    className={`w-8 h-8 rounded-lg border-2 transition ${
                      selected
                        ? "border-neon-blue ring-2 ring-neon-blue/30"
                        : "border-white/10 hover:border-white/30"
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
              {filters.color && !COLOR_SWATCHES.some((c) => c.hex === filters.color) && (
                <span className="text-xs text-slate-500 self-center">Custom: {filters.color}</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SparklesDot() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
    </svg>
  );
}
