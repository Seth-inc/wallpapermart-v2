import type { AIProvider, AIModelName, GenerationRequest, GenerationResult } from "../types";
import { MODEL_OVERRIDES } from "../config";

const NAME = "Together AI";

/**
 * Together AI — FLUX / SDXL via the `images/generations` API (base64 result).
 *
 * Credentials: TOGETHER_API_KEY.
 */
export class TogetherProvider implements AIProvider {
  name = NAME;
  models = Object.keys(MODEL_OVERRIDES[NAME] ?? {}) as AIModelName[];

  isConfigured(): boolean {
    return Boolean(process.env.TOGETHER_API_KEY);
  }

  async healthCheck(): Promise<{ healthy: boolean; detail?: string }> {
    return {
      healthy: this.isConfigured(),
      detail: this.isConfigured() ? undefined : "TOGETHER_API_KEY not set",
    };
  }

  async generate(request: GenerationRequest): Promise<GenerationResult> {
    const apiKey = process.env.TOGETHER_API_KEY;
    if (!apiKey) {
      throw new Error("TOGETHER_API_KEY is not configured");
    }

    const modelId = MODEL_OVERRIDES[NAME]?.[request.model];
    if (!modelId) {
      throw new Error(`Together AI does not serve model "${request.model}"`);
    }

    const res = await fetch("https://api.together.xyz/v1/images/generations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: modelId,
        prompt: request.prompt,
        ...(request.negativePrompt ? { negative_prompt: request.negativePrompt } : {}),
        width: request.width,
        height: request.height,
        n: 1,
        response_format: "b64_json",
      }),
    });

    if (!res.ok) {
      const errorBody = await res.text().catch(() => "");
      throw new Error(`Together AI API error (${res.status}): ${errorBody}`);
    }

    const data = await res.json();
    const b64 = data.data?.[0]?.b64_json;
    if (!b64) {
      throw new Error("Together AI returned no image data");
    }

    return {
      imageBuffer: Buffer.from(b64, "base64"),
      mimeType: "image/png",
    };
  }
}
