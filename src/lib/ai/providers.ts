/**
 * AI provider facade — keeps the legacy import surface stable.
 *
 * The real implementation lives in `./manager` (`AIProviderManager`) with the
 * provider registry in `./providers/`. Callers that predate the manager still
 * import `getProvider` / `getAvailableModels` from this module; new callers
 * should use `aiProviderManager` directly.
 */
import type { AIModelName } from "./types";
import { aiProviderManager, AIProviderError } from "./manager";

export { aiProviderManager, AIProviderError };

/** Highest-priority configured provider for a model (legacy signature). */
export function getProvider(model: AIModelName) {
  return aiProviderManager.getProvider(model);
}

/** All known models with provider-level availability (legacy signature). */
export function getAvailableModels() {
  return aiProviderManager.getAvailableModels();
}
