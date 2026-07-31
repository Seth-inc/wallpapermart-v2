import type { AIProvider, AIModelName, GenerationRequest, GenerationResult } from "../types";
import { MODEL_OVERRIDES } from "../config";

const NAME = "Stability AI";

/**
 * Stability AI — SDXL / SD3 via the v1 generation API.
 */
export class StabilityAIProvider implements AIProvider {
  name = NAME;
  models = Object.keys(MODEL_OVERRIDES[NAME] ?? {}) as AIModelName[];

  isConfigured(): boolean {
    return Boolean(process.env.STABILITY_API_KEY);
  }

  async healthCheck(): Promise<{ healthy: boolean; detail?: string }> {
    return {
      healthy: this.isConfigured(),
      detail: this.isConfigured() ? undefined : "STABILITY_API_KEY not set",
    };
  }

  async generate(request: GenerationRequest): Promise<GenerationResult> {
    const apiKey = process.env.STABILITY_API_KEY;
    if (!apiKey) {
      throw new Error("STABILITY_API_KEY is not configured");
    }

    const engineId = MODEL_OVERRIDES[NAME]?.[request.model] ?? "stable-diffusion-xl-1024-v1-0";

    const response = await fetch(
      `https://api.stability.ai/v1/generation/${engineId}/text-to-image`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          Accept: "image/png",
        },
        body: JSON.stringify({
          text_prompts: [
            { text: request.prompt, weight: 1 },
            ...(request.negativePrompt
              ? [{ text: request.negativePrompt, weight: -1 }]
              : []),
          ],
          cfg_scale: 7,
          height: request.height,
          width: request.width,
          samples: 1,
          steps: 30,
        }),
      },
    );

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`Stability AI API error (${response.status}): ${body}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return {
      imageBuffer: Buffer.from(arrayBuffer),
      mimeType: "image/png",
    };
  }
}
