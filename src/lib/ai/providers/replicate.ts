import type { AIProvider, AIModelName, GenerationRequest, GenerationResult } from "../types";
import { MODEL_OVERRIDES } from "../config";

const NAME = "Replicate";

/**
 * Replicate — FLUX Pro / FLUX 1.1 Pro via the predictions API (polling).
 */
export class ReplicateProvider implements AIProvider {
  name = NAME;
  models = Object.keys(MODEL_OVERRIDES[NAME] ?? {}) as AIModelName[];

  isConfigured(): boolean {
    return Boolean(process.env.REPLICATE_API_KEY);
  }

  async healthCheck(): Promise<{ healthy: boolean; detail?: string }> {
    return {
      healthy: this.isConfigured(),
      detail: this.isConfigured() ? undefined : "REPLICATE_API_KEY not set",
    };
  }

  async generate(request: GenerationRequest): Promise<GenerationResult> {
    const apiKey = process.env.REPLICATE_API_KEY;
    if (!apiKey) {
      throw new Error("REPLICATE_API_KEY is not configured");
    }

    const modelId = MODEL_OVERRIDES[NAME]?.[request.model];
    if (!modelId) {
      throw new Error(`Replicate does not serve model "${request.model}"`);
    }

    // Start the prediction
    const createRes = await fetch(`https://api.replicate.com/v1/models/${modelId}/predictions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input: {
          prompt: request.prompt,
          negative_prompt: request.negativePrompt ?? "",
          width: request.width,
          height: request.height,
          num_outputs: 1,
        },
      }),
    });

    if (!createRes.ok) {
      const body = await createRes.text().catch(() => "");
      throw new Error(`Replicate API error (${createRes.status}): ${body}`);
    }

    const prediction = await createRes.json();
    const predictionId = prediction.id;

    // Poll until complete
    const maxAttempts = 60;
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, 2000));

      const getRes = await fetch(`https://api.replicate.com/v1/predictions/${predictionId}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });

      if (!getRes.ok) continue;

      const status = await getRes.json();

      if (status.status === "succeeded") {
        const imageUrl = status.output?.[0];
        if (!imageUrl) throw new Error("Replicate returned no image URL");

        const imgRes = await fetch(imageUrl);
        const arrayBuffer = await imgRes.arrayBuffer();
        return {
          imageBuffer: Buffer.from(arrayBuffer),
          mimeType: "image/png",
        };
      }

      if (status.status === "failed") {
        throw new Error(`Replicate prediction failed: ${status.error ?? "unknown"}`);
      }
      // else "starting" or "processing" — continue polling
    }

    throw new Error("Replicate prediction timed out");
  }
}
