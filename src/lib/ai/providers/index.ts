import type { AIProvider } from "../types";
import { StabilityAIProvider } from "./stability";
import { ReplicateProvider } from "./replicate";
import { FalProvider } from "./fal";
import { HuggingFaceProvider } from "./huggingface";
import { TogetherProvider } from "./together";

/**
 * Every provider implementation. The AIProviderManager applies priority
 * ordering and failover on top of this registry.
 */
export const ALL_PROVIDERS: AIProvider[] = [
  new StabilityAIProvider(),
  new ReplicateProvider(),
  new FalProvider(),
  new HuggingFaceProvider(),
  new TogetherProvider(),
];
