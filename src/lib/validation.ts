import sharp, { type Metadata } from "sharp";

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
  width: number;
  height: number;
  aspectRatio: number;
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
 */
export async function validateImage(
  buffer: Buffer,
  mimeType: string,
): Promise<ImageValidationResult> {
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
  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File too large (${(buffer.length / 1024 / 1024).toFixed(1)} MB). Maximum is ${MAX_FILE_SIZE_BYTES / 1024 / 1024} MB.`,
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

  if (width < MIN_DIMENSION || height < MIN_DIMENSION) {
    return {
      valid: false,
      error: `Image too small (${width}×${height}). Minimum is ${MIN_DIMENSION}×${MIN_DIMENSION} pixels.`,
      width,
      height,
      aspectRatio: width / height,
    };
  }

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    return {
      valid: false,
      error: `Image too large (${width}×${height}). Maximum is ${MAX_DIMENSION}×${MAX_DIMENSION} pixels.`,
      width,
      height,
      aspectRatio: width / height,
    };
  }

  const aspectRatio = width / height;
  if (aspectRatio < MIN_ASPECT_RATIO || aspectRatio > MAX_ASPECT_RATIO) {
    return {
      valid: false,
      error: `Aspect ratio ${aspectRatio.toFixed(2)} is out of range. Must be between ${MIN_ASPECT_RATIO} and ${MAX_ASPECT_RATIO}.`,
      width,
      height,
      aspectRatio,
    };
  }

  return { valid: true, width, height, aspectRatio };
}
