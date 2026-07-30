import sharp from "sharp";
import crypto from "node:crypto";
import { db } from "@/db";
import { wallpapers } from "@/db/schema";
import { eq, sql, ne, isNotNull } from "drizzle-orm";

export interface DuplicateResult {
  isDuplicate: boolean;
  confidence: number;
  duplicateOf?: number;
  duplicateSlug?: string;
}

export class UploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadError";
  }
}

/**
 * DuplicateDetectionService — prevents duplicate wallpapers
 * using exact SHA-256 matching and perceptual difference hashing (dHash).
 *
 * The pipeline:
 *   1. Compute exact SHA-256 hash → reject immediately if collision found
 *   2. Compute 64-bit dHash → check Hamming distance against existing hashes
 *   3. High-confidence match (≥0.90) → reject
 *   4. Medium-confidence match (0.75–0.90) → flag as possible duplicate
 */
export class DuplicateDetectionService {
  /**
   * Compute exact SHA-256 hash of the image buffer.
   */
  computeExactHash(buffer: Buffer): string {
    return crypto.createHash("sha256").update(buffer).digest("hex");
  }

  /**
   * Compute a 64-bit difference hash (dHash) from an image buffer.
   *
   * Algorithm:
   *   1. Convert to grayscale, resize to 9×8 pixels
   *   2. Compare each adjacent column — left brighter than right → 1, else 0
   *   3. Pack 64 bits into a hex string
   *
   * This produces a 16-character hex fingerprint.
   */
  async computePerceptualHash(buffer: Buffer): Promise<string> {
    // Resize to 9x8 grayscale — gives exactly 64 comparisons
    const { data, info } = await sharp(buffer)
      .grayscale()
      .resize(9, 8, { fit: "fill" })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const pixels = new Uint8Array(data);
    let hash = BigInt(0);
    let bitIndex = 0;

    for (let row = 0; row < info.height; row++) {
      for (let col = 0; col < info.width - 1; col++) {
        const left = pixels[row * info.width + col];
        const right = pixels[row * info.width + col + 1];
        if (left > right) {
          hash |= (BigInt(1) << BigInt(bitIndex));
        }
        bitIndex++;
      }
    }

    return hash.toString(16).padStart(16, "0");
  }

  /**
   * Compute Hamming distance between two dHash hex strings.
   * Returns a value between 0 (identical) and 64 (completely different).
   */
  hammingDistance(hash1: string, hash2: string): number {
    const h1 = BigInt("0x" + hash1);
    const h2 = BigInt("0x" + hash2);
    const xor = h1 ^ h2;

    // Popcount (count set bits)
    let distance = 0;
    let temp = xor;
    while (temp > BigInt(0)) {
      distance += Number(temp & BigInt(1));
      temp >>= BigInt(1);
    }

    return distance;
  }

  /**
   * Convert Hamming distance to a confidence score (0.0 – 1.0).
   */
  distanceToConfidence(distance: number): number {
    return 1 - distance / 64;
  }

  /**
   * Check a buffer against all existing wallpapers in the database.
   *
   * @param buffer  Raw image bytes
   * @param threshold  Minimum confidence to consider a match (default 0.85)
   * @returns  DuplicateResult or null if no match found
   */
  async findDuplicate(
    buffer: Buffer,
    threshold = 0.85,
  ): Promise<DuplicateResult | null> {
    // Step 1: Exact hash check (fast, decisive)
    const exactHash = this.computeExactHash(buffer);

    const exactMatch = await db
      .select({ id: wallpapers.id, slug: wallpapers.slug })
      .from(wallpapers)
      .where(eq(wallpapers.exactHash, exactHash))
      .limit(1);

    if (exactMatch.length > 0) {
      return {
        isDuplicate: true,
        confidence: 1.0,
        duplicateOf: exactMatch[0].id,
        duplicateSlug: exactMatch[0].slug,
      };
    }

    // Step 2: Perceptual hash (similarity check)
    const perceptualHash = await this.computePerceptualHash(buffer);
    const dHash = perceptualHash;

    // Get all wallpapers that have a perceptual hash
    const existing = await db
      .select({ id: wallpapers.id, slug: wallpapers.slug, perceptualHash: wallpapers.perceptualHash })
      .from(wallpapers)
      .where(isNotNull(wallpapers.perceptualHash));

    for (const wp of existing) {
      if (!wp.perceptualHash) continue;

      const distance = this.hammingDistance(dHash, wp.perceptualHash);
      const confidence = this.distanceToConfidence(distance);

      if (confidence >= threshold) {
        return {
          isDuplicate: true,
          confidence,
          duplicateOf: wp.id,
          duplicateSlug: wp.slug,
        };
      }
    }

    return null;
  }

  /**
   * Full pipeline: compute both hashes and check for duplicates.
   *
   * @returns  Object with hashes and any duplicate info found.
   */
  async analyze(buffer: Buffer, threshold = 0.85): Promise<{
    exactHash: string;
    perceptualHash: string;
    duplicate: DuplicateResult | null;
  }> {
    const exactHash = this.computeExactHash(buffer);
    const perceptualHash = await this.computePerceptualHash(buffer);
    const duplicate = await this.findDuplicate(buffer, threshold);

    return { exactHash, perceptualHash, duplicate };
  }
}

/** Singleton export */
export const duplicateDetectionService = new DuplicateDetectionService();
