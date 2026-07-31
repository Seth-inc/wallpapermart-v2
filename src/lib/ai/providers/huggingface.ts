import type { AIProvider, AIModelName, GenerationRequest, GenerationResult } from "../types";
import { MODEL_OVERRIDES } from "../config";

const NAME = "Hugging Face";

/**
 * Hugging Face Inference API — FLUX / SDXL via `api-inference.huggingface.co`.
 *
 * Returns raw image bytes. Cold-started models answer 503 while loading, so a
 * short internal retry is used on top of the manager's outer retry policy.
 * Credentials: HF_API_KEY.
 */
export class HuggingFaceProvider implements AIProvider {
  name = NAME;
  models = Object.keys(MODEL_OVERRIDES[NAME] ?? {}) as AIModelName[];

  isConfigured(): boolean {
    return Boolean(process.env.HF_API_KEY);
  }

  async healthCheck(): Promise<{ healthy: boolean; detail?: string }> {
    if (!this.isConfigured()) {
      return { healthy: false, detail: "HF_API_KEY not set" };
    }
    // Free reachability probe: the model-info endpoint costs nothing and is
    // a real liveness signal without triggering an expensive generation.
    try {
      const modelId = MODEL_OVERRIDES[NAME]?.[this.models[0]];
      if (!modelId) return { healthy: true };
      const res = await fetch(`https://api-inference.huggingface.co/models/${modelId}`, {
        headers: { Authorization: `Bearer ${process.env.HF_API_KEY}` },
      });
      return {
        healthy: res.ok,
        detail: res.ok ? undefined : `model info HTTP ${res.status}`,
      };
    } catch (error) {
      return { healthy: false, detail: error instanceof Error ? error.message : String(error) };
    }
  }

  async generate(request: GenerationRequest): Promise<GenerationResult> {
    const apiKey = process.env.HF_API_KEY;
    if (!apiKey) {
      throw new Error("HF_API_KEY is not configured");
    }

    const modelId = MODEL_OVERRIDES[NAME]?.[request.model];
    if (!modelId) {
      throw new Error(`Hugging Face does not serve model "${request.model}"`);
    }

    const url = `https://api-inference.huggingface.co/models/${modelId}`;
    const headers = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    };
    const body = JSON.stringify({
      inputs: request.prompt,
      parameters: {
        ...(request.negativePrompt ? { negative_prompt: request.negativePrompt } : {}),
        width: request.width,
        height: request.height,
      },
    });

    // 503 = model is cold-starting; back off briefly and retry inside the provider.
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(url, { method: "POST", headers, body });

      if (res.status === 503 || res.status === 429) {
        await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
        continue;
      }
      if (!res.ok) {
        const errorBody = await res.text().catch(() => "");
        throw new Error(`Hugging Face API error (${res.status}): ${errorBody}`);
      }

      const contentType = res.headers.get("content-type") ?? "image/png";
      const buffer = Buffer.from(await res.arrayBuffer());
      // Some endpoints reply with a JSON error envelope instead of an image.
      if (contentType.includes("application/json")) {
        const text = buffer.toString("utf8").slice(0, 500);
        throw new Error(`Hugging Face returned JSON (${text})`);
      }
      return { imageBuffer: buffer, mimeType: contentType };
    }

    throw new Error("Hugging Face model still loading after retries");
  }
}
