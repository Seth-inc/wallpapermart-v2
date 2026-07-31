import type { AIProvider, AIModelName, GenerationRequest, GenerationResult } from "../types";
import { MODEL_OVERRIDES } from "../config";

const NAME = "fal.ai";

/**
 * fal.ai — FLUX Schnell / Dev / Pro via the queue API (submit → poll → fetch).
 *
 * Credentials: FAL_API_KEY.
 */
export class FalProvider implements AIProvider {
  name = NAME;
  models = Object.keys(MODEL_OVERRIDES[NAME] ?? {}) as AIModelName[];

  isConfigured(): boolean {
    return Boolean(process.env.FAL_API_KEY);
  }

  async healthCheck(): Promise<{ healthy: boolean; detail?: string }> {
    return {
      healthy: this.isConfigured(),
      detail: this.isConfigured() ? undefined : "FAL_API_KEY not set",
    };
  }

  async generate(request: GenerationRequest): Promise<GenerationResult> {
    const apiKey = process.env.FAL_API_KEY;
    if (!apiKey) {
      throw new Error("FAL_API_KEY is not configured");
    }

    const modelId = MODEL_OVERRIDES[NAME]?.[request.model];
    if (!modelId) {
      throw new Error(`fal.ai does not serve model "${request.model}"`);
    }

    const baseUrl = `https://queue.fal.run/${modelId}`;
    const headers = {
      "Content-Type": "application/json",
      Authorization: `Key ${apiKey}`,
    };

    // Submit the generation request.
    const createRes = await fetch(baseUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        prompt: request.prompt,
        ...(request.negativePrompt ? { negative_prompt: request.negativePrompt } : {}),
        image_size: { width: request.width, height: request.height },
        num_images: 1,
      }),
    });

    if (!createRes.ok) {
      const body = await createRes.text().catch(() => "");
      throw new Error(`fal.ai API error (${createRes.status}): ${body}`);
    }

    const queued = await createRes.json();
    const requestId = queued.request_id;
    if (!requestId) {
      throw new Error("fal.ai returned no request_id");
    }

    const statusUrl = queued.status_url ?? `${baseUrl}/requests/${requestId}/status`;
    const resultUrl = queued.response_url ?? `${baseUrl}/requests/${requestId}`;

    // Poll until the job completes (~2 min ceiling).
    const maxAttempts = 120;
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, 1000));

      const statusRes = await fetch(statusUrl, { headers });
      if (!statusRes.ok) continue;

      const status = await statusRes.json();

      if (status.status === "COMPLETED") {
        const resultRes = await fetch(resultUrl, { headers });
        if (!resultRes.ok) {
          throw new Error(`fal.ai result fetch failed (${resultRes.status})`);
        }
        const result = await resultRes.json();
        const image = result.images?.[0];
        if (!image?.url) {
          throw new Error("fal.ai returned no image URL");
        }

        const imgRes = await fetch(image.url);
        const buffer = Buffer.from(await imgRes.arrayBuffer());
        const mimeType = image.content_type ?? imgRes.headers.get("content-type") ?? "image/png";
        return { imageBuffer: buffer, mimeType };
      }

      if (status.status === "FAILED" || status.status === "CANCELED") {
        throw new Error(`fal.ai generation ${status.status.toLowerCase()}: ${status.error ?? "unknown"}`);
      }
      // else "IN_QUEUE" or "IN_PROGRESS" — keep polling
    }

    throw new Error("fal.ai request timed out");
  }
}
