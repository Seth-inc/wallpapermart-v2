import { aiProviderManager } from "@/lib/ai/providers";
import { buildPrompt, extractTrendingTopics, suggestResolution } from "@/lib/ai/prompts";
import { validateImage } from "@/lib/validation";
import { uploadService, type UploadParams } from "./UploadService";
import type { AIModelName, GenerationConfig } from "@/lib/ai/types";
import { db } from "@/db";
import { searchLogs } from "@/db/schema";
import { desc } from "drizzle-orm";

export interface GenerateResult {
  success: boolean;
  wallpaperId?: number;
  slug?: string;
  title?: string;
  error?: string;
}

/**
 * Orchestrates AI wallpaper generation.
 *
 * Pipeline:
 *   select model → build prompt → call provider → validate result →
 *   basic NSFW check → persist via UploadService → return
 */
export class GenerationService {
  /**
   * Generate a single wallpaper.
   */
  async generate(config: GenerationConfig): Promise<GenerateResult> {
    try {
      // 1. Build prompt from category + trending topics
      const recentLogs = await db
        .select({ query: searchLogs.query })
        .from(searchLogs)
        .orderBy(desc(searchLogs.createdAt))
        .limit(50);

      const trending = extractTrendingTopics(recentLogs);
      const prompt = buildPrompt(config.category, config.style);
      const resolution = suggestResolution(config.category);

      // 2. Call the AI provider (AIProviderManager handles provider selection,
      //    retries, and cross-provider failover).
      const result = await aiProviderManager.generate({
        prompt,
        model: config.model,
        width: resolution.width,
        height: resolution.height,
      });

      // 3. Validate the generated image
      const validation = await validateImage(result.imageBuffer, result.mimeType);
      if (!validation.valid) {
        throw new Error(`Generated image failed validation: ${validation.error}`);
      }

      // 4. Basic quality check — reject extremely small images
      if (validation.width < 400 || validation.height < 400) {
        throw new Error(`Generated image too small (${validation.width}×${validation.height})`);
      }

      // 5. Persist via UploadService (unified pipeline)
      const title = this._generateTitle(prompt, config.category);
      const uploaded = await uploadService.handleUpload({
        file: result.imageBuffer,
        mimeType: result.mimeType,
        title,
        category: config.category,
        source: "ai",
        creatorId: 1, // system/admin user
        creatorName: "AI Engine",
        isAiGenerated: true,
        aiModel: config.model,
        aiPrompt: prompt,
        tags: [config.category.toLowerCase(), config.model, ...trending.slice(0, 3)],
      });

      return {
        success: true,
        wallpaperId: uploaded.wallpaper.id,
        slug: uploaded.wallpaper.slug,
        title: uploaded.wallpaper.title,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Generation failed";
      return { success: false, error: message };
    }
  }

  /**
   * Generate multiple wallpapers.
   */
  async generateBatch(config: GenerationConfig): Promise<GenerateResult[]> {
    const results: GenerateResult[] = [];
    for (let i = 0; i < config.count; i++) {
      const result = await this.generate(config);
      results.push(result);
    }
    return results;
  }

  /**
   * Create a human-readable title from the prompt.
   */
  private _generateTitle(prompt: string, category: string): string {
    // Extract first few meaningful words from the prompt
    const words = prompt
      .replace(/[{}]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .slice(0, 5);

    if (words.length >= 2) {
      return words
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
    }

    return `${category} AI #${Date.now().toString(36)}`;
  }
}

/** Singleton export */
export const generationService = new GenerationService();

/**
 * Return the available models with their status.
 */
export function getModelStatuses() {
  return aiProviderManager.getAvailableModels();
}
