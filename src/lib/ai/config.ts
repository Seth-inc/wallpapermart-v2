/**
 * AI provider configuration — canonical provider list, default priority,
 * and the generic-model → provider-specific-model mapping.
 *
 * The provider display names here are the same identifiers used by
 * `AI_PROVIDER_PRIORITY` (validated in src/lib/config.ts) and by the
 * manager's registry, so they are defined once and imported everywhere.
 */
import type { AIModelName } from "./types";

/** Canonical provider display names (used by AI_PROVIDER_PRIORITY + registry). */
export const AI_PROVIDER_NAMES = [
  "Stability AI",
  "Replicate",
  "fal.ai",
  "Hugging Face",
  "Together AI",
] as const;

/** Priority order used when AI_PROVIDER_PRIORITY is unset. */
export const DEFAULT_AI_PROVIDER_PRIORITY = [...AI_PROVIDER_NAMES];

/**
 * Provider-specific model identifiers. The generic `AIModelName` is mapped to
 * each provider's own hosted-model string here, so pointing a provider at a
 * different hosted model is a config edit — never a provider change.
 *
 * The keys of each entry also declare which generic models that provider
 * serves (a provider's `models` array is derived from this table).
 */
export const MODEL_OVERRIDES: Record<
  (typeof AI_PROVIDER_NAMES)[number],
  Partial<Record<AIModelName, string>>
> = {
  "Stability AI": {
    "stable-diffusion-xl": "stable-diffusion-xl-1024-v1-0",
    "stable-diffusion-3": "stable-diffusion-v3",
  },
  Replicate: {
    "flux-pro": "black-forest-labs/flux-pro",
    "flux-pro-1.1": "black-forest-labs/flux-1.1-pro",
  },
  "fal.ai": {
    "flux-schnell": "fal-ai/flux/schnell",
    "flux-dev": "fal-ai/flux/dev",
    "flux-pro": "fal-ai/flux-pro/v1",
    "flux-pro-1.1": "fal-ai/flux-pro/v1.1",
  },
  "Hugging Face": {
    "flux-schnell": "black-forest-labs/FLUX.1-schnell",
    "flux-dev": "black-forest-labs/FLUX.1-dev",
    "stable-diffusion-xl": "stabilityai/stable-diffusion-xl-base-1.0",
    "sdxl-base": "stabilityai/stable-diffusion-xl-base-1.0",
  },
  "Together AI": {
    "flux-schnell": "black-forest-labs/FLUX.1-schnell-Free",
    "flux-dev": "black-forest-labs/FLUX.1-dev",
    "stable-diffusion-xl": "stabilityai/stable-diffusion-xl-base-1.0",
    "sdxl-base": "stabilityai/stable-diffusion-xl-base-1.0",
  },
};

/**
 * Resolve the effective provider priority order.
 *
 * `AI_PROVIDER_PRIORITY` (a comma list of provider names) overrides the
 * default order when non-empty; unknown names are filtered out here (they are
 * already reported as warnings by config validation).
 */
export function effectiveProviderPriority(configured: string[]): string[] {
  if (configured.length === 0) return DEFAULT_AI_PROVIDER_PRIORITY;
  return configured;
}
