import type { AIProvider, GenerationRequest, GenerationResult, AIModelName } from "./types";

// ──────────────────────────────────────────────
// Stability AI (SDXL / SD3)
// ──────────────────────────────────────────────

class StabilityAIProvider implements AIProvider {
  name = "Stability AI";
  models: AIModelName[] = ["stable-diffusion-xl", "stable-diffusion-3"];

  async generate(request: GenerationRequest): Promise<GenerationResult> {
    const apiKey = process.env.STABILITY_API_KEY;
    if (!apiKey) {
      throw new Error("STABILITY_API_KEY is not configured");
    }

    const engineId = request.model === "stable-diffusion-3" ? "stable-diffusion-v3" : "stable-diffusion-xl-1024-v1-0";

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

// ──────────────────────────────────────────────
// Replicate (FLUX Pro)
// ──────────────────────────────────────────────

class ReplicateProvider implements AIProvider {
  name = "Replicate";
  models: AIModelName[] = ["flux-pro"];

  async generate(request: GenerationRequest): Promise<GenerationResult> {
    const apiKey = process.env.REPLICATE_API_KEY;
    if (!apiKey) {
      throw new Error("REPLICATE_API_KEY is not configured");
    }

    // Start the prediction
    const createRes = await fetch("https://api.replicate.com/v1/models/black-forest-labs/flux-pro/predictions", {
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

// ──────────────────────────────────────────────
// Registry
// ──────────────────────────────────────────────

const providers: AIProvider[] = [
  new StabilityAIProvider(),
  new ReplicateProvider(),
];

/**
 * Get the appropriate provider for a given model.
 */
export function getProvider(model: AIModelName): AIProvider {
  const provider = providers.find((p) => p.models.includes(model));
  if (!provider) {
    throw new Error(`No provider available for model "${model}"`);
  }
  return provider;
}

/**
 * List all available models (those with API keys configured).
 */
export function getAvailableModels(): { model: AIModelName; provider: string; available: boolean }[] {
  const hasKey: Partial<Record<AIModelName, boolean>> = {
    "stable-diffusion-xl": !!process.env.STABILITY_API_KEY,
    "stable-diffusion-3": !!process.env.STABILITY_API_KEY,
    "flux-pro": !!process.env.REPLICATE_API_KEY,
    "dall-e-3": !!process.env.OPENAI_API_KEY,
  };

  return providers.flatMap((p) =>
    p.models.map((model) => ({
      model,
      provider: p.name,
      available: hasKey[model] ?? false,
    })),
  );
}
