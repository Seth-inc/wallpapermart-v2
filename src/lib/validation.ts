import sharp, { type Metadata } from "sharp";

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
  width: number;
  height: number;
  aspectRatio: number;
}

/** Per-use overrides — profile avatars/covers are smaller and flatter. */
export interface ValidateImageOptions {
  minDimension?: number;
  maxDimension?: number;
  minAspectRatio?: number;
  maxAspectRatio?: number;
  maxBytes?: number;
}

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB
const MIN_DIMENSION = 400;
const MAX_DIMENSION = 16_000;
const MIN_ASPECT_RATIO = 0.3;
const MAX_ASPECT_RATIO = 3.0;

/**
 * Validate an image buffer on the server.
 *
 * The server is the authoritative validator — client-provided dimensions
 * are never trusted.  `sharp` reads the actual image metadata.
 *
 * @param buffer  Raw file bytes
 * @param mimeType  Declared MIME type (from multipart form)
 * @param options  Optional per-use overrides (e.g. avatar/covers)
 */
export async function validateImage(
  buffer: Buffer,
  mimeType: string,
  options: ValidateImageOptions = {},
): Promise<ImageValidationResult> {
  const maxBytes = options.maxBytes ?? MAX_FILE_SIZE_BYTES;
  const minDimension = options.minDimension ?? MIN_DIMENSION;
  const maxDimension = options.maxDimension ?? MAX_DIMENSION;
  const minAspectRatio = options.minAspectRatio ?? MIN_ASPECT_RATIO;
  const maxAspectRatio = options.maxAspectRatio ?? MAX_ASPECT_RATIO;

  // --- MIME type check ---
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      valid: false,
      error: `Unsupported file type "${mimeType}". Allowed: JPEG, PNG, WebP.`,
      width: 0,
      height: 0,
      aspectRatio: 0,
    };
  }

  // --- File size check ---
  if (buffer.length > maxBytes) {
    return {
      valid: false,
      error: `File too large (${(buffer.length / 1024 / 1024).toFixed(1)} MB). Maximum is ${maxBytes / 1024 / 1024} MB.`,
      width: 0,
      height: 0,
      aspectRatio: 0,
    };
  }

  // --- Image metadata (server-authoritative) ---
  let metadata: Metadata;
  try {
    metadata = await sharp(buffer).metadata();
  } catch {
    return {
      valid: false,
      error: "Could not decode image. The file may be corrupt or not a valid image.",
      width: 0,
      height: 0,
      aspectRatio: 0,
    };
  }

  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;

  if (width < minDimension || height < minDimension) {
    return {
      valid: false,
      error: `Image too small (${width}×${height}). Minimum is ${minDimension}×${minDimension} pixels.`,
      width,
      height,
      aspectRatio: width / height,
    };
  }

  if (width > maxDimension || height > maxDimension) {
    return {
      valid: false,
      error: `Image too large (${width}×${height}). Maximum is ${maxDimension}×${maxDimension} pixels.`,
      width,
      height,
      aspectRatio: width / height,
    };
  }

  const aspectRatio = width / height;
  if (aspectRatio < minAspectRatio || aspectRatio > maxAspectRatio) {
    return {
      valid: false,
      error: `Aspect ratio ${aspectRatio.toFixed(2)} is out of range. Must be between ${minAspectRatio} and ${maxAspectRatio}.`,
      width,
      height,
      aspectRatio,
    };
  }

  return { valid: true, width, height, aspectRatio };
}

/** Max characters for a search query. */
export const SEARCH_QUERY_MAX = 100;

/**
 * Sanitize a user-supplied search query.
 *
 * Removes control characters and trims/caps the length. `%` and `_` are kept
 * intentionally — the query is always parameter-bound (ILIKE with a bind
 * placeholder), so LIKE wildcards in the input are harmless to SQL safety.
 */
export function sanitizeSearchInput(raw: string): string {
  // Drop C0 control chars (U+0000–U+001F) and DEL (U+007F) without a regex
  // char class, then trim and cap the length.
  let out = "";
  for (const ch of raw) {
    const code = ch.charCodeAt(0);
    if (code < 32 || code === 127) continue;
    out += ch;
    if (out.length >= SEARCH_QUERY_MAX) break;
  }
  return out.trim();
}

/**
 * Parse a page/limit query param with safe bounds.
 *
 * Returns `fallback` when the value is missing, not an integer, or below 1;
 * clamps to `max` so callers can never request unbounded offsets.
 */
export function parsePositiveInt(
  raw: string | null | undefined,
  fallback: number,
  max = 100,
): number {
  if (raw === null || raw === undefined || raw === "") return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(n, max);
}
