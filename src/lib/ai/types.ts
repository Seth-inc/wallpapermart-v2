export type AIModelName =
  | "stable-diffusion-xl"
  | "stable-diffusion-3"
  | "flux-pro"
  | "flux-schnell"
  | "flux-dev"
  | "flux-pro-1.1"
  | "sdxl-base"
  | "dall-e-3";

export interface GenerationRequest {
  prompt: string;
  negativePrompt?: string;
  width: number;
  height: number;
  model: AIModelName;
}

export interface GenerationResult {
  imageBuffer: Buffer;
  mimeType: string;
  seed?: number;
}

export interface AIProvider {
  name: string;
  models: AIModelName[];
  generate(request: GenerationRequest): Promise<GenerationResult>;
  /** Whether this provider has its API credentials configured. */
  isConfigured(): boolean;
  /**
   * Optional live probe used by deep health checks. Implementations should be
   * cheap and non-destructive — a configuration check at minimum, an HTTP
   * reachability probe when the provider offers a free endpoint.
   */
  healthCheck?(): Promise<{ healthy: boolean; detail?: string }>;
}

export interface GenerationConfig {
  model: AIModelName;
  category: string;
  style?: string;
  count: number;
}

/** Provider status snapshot for health endpoints and the admin UI. */
export interface ProviderHealth {
  name: string;
  configured: boolean;
  models: AIModelName[];
  healthy: boolean;
  detail?: string;
  checkedAt: string;
}
