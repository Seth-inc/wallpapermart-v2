import sharp from "sharp";

export interface ExtractedMetadata {
  dominantColors: string[];
  orientation: "portrait" | "landscape" | "square";
  aspectRatio: number;
  resolutionLabel: string;
}

/**
 * MetadataService — auto-extracts rich metadata from wallpaper images.
 *
 * All extraction is done server-side using Sharp, with no manual entry.
 * Called during the upload pipeline after the image is validated.
 */
export class MetadataService {
  /**
   * Extract dominant colors, orientation, aspect ratio, and resolution label.
   *
   * @param buffer  Raw image bytes
   * @param width   Image width in pixels (from validation)
   * @param height  Image height in pixels (from validation)
   */
  async extractMetadata(
    buffer: Buffer,
    width: number,
    height: number,
  ): Promise<ExtractedMetadata> {
    const [colors, orientation, aspectRatio, resolutionLabel] = await Promise.all([
      this.extractDominantColors(buffer),
      this.determineOrientation(width, height),
      this.calculateAspectRatio(width, height),
      this.labelResolution(width, height),
    ]);

    return { dominantColors: colors, orientation, aspectRatio, resolutionLabel };
  }

  /**
   * Extract dominant colors from the image using Sharp's stats().
   *
   * Approach:
   *   1. Downscale to 150px wide to reduce noise
   *   2. Sample pixels and cluster into 6–8 most common colors
   *   3. Return as hex strings
   */
  private async extractDominantColors(buffer: Buffer): Promise<string[]> {
    // Downscale and sample pixels
    const { data, info } = await sharp(buffer)
      .resize(150, null, { fit: "inside" })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const pixels = new Uint8Array(data);
    const colorMap = new Map<string, number>();

    // Sample every 4th pixel for performance
    const step = 4;
    for (let i = 0; i < pixels.length; i += step * info.channels) {
      if (i + 2 >= pixels.length) break;
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];

      // Quantize: round each channel to nearest 32 for grouping. Clamp to 255
      // so the resulting hex never overflows ("256" would produce a broken
      // 9-char "#100…" string for bright pixels).
      const qr = Math.min(255, Math.round(r / 32) * 32);
      const qg = Math.min(255, Math.round(g / 32) * 32);
      const qb = Math.min(255, Math.round(b / 32) * 32);
      const key = `${qr},${qg},${qb}`;

      colorMap.set(key, (colorMap.get(key) ?? 0) + 1);
    }

    // Sort by frequency, pick top 8
    const sorted = [...colorMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    // Convert quantized back to hex
    return sorted.map(([key]) => {
      const [r, g, b] = key.split(",").map(Number);
      return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
    });
  }

  /**
   * Determine image orientation from dimensions.
   */
  private determineOrientation(
    width: number,
    height: number,
  ): "portrait" | "landscape" | "square" {
    if (width > height) return "landscape";
    if (height > width) return "portrait";
    return "square";
  }

  /**
   * Calculate aspect ratio as width/height rounded to 2 decimal places,
   * multiplied by 100 for integer storage.
   */
  private calculateAspectRatio(width: number, height: number): number {
    return Math.round((width / height) * 100);
  }

  /**
   * Map resolution to a human-readable label based on pixel count.
   *
   * - < 0.5 MP → SD
   * - 0.5–1 MP → HD
   * - 1–2 MP → Full HD
   * - 2–5 MP → QHD
   * - 5–8 MP → 4K
   * - > 8 MP → 8K
   */
  private labelResolution(width: number, height: number): string {
    const megapixels = (width * height) / 1_000_000;

    if (megapixels >= 8) return "8K";
    if (megapixels >= 5) return "4K";
    if (megapixels >= 2) return "QHD";
    if (megapixels >= 1) return "Full HD";
    if (megapixels >= 0.5) return "HD";
    return "SD";
  }
}

/** Singleton export */
export const metadataService = new MetadataService();
