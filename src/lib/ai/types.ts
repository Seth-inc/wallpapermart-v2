export type AIModelName =
  | "stable-diffusion-xl"
  | "stable-diffusion-3"
  | "flux-pro"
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
}

export interface GenerationConfig {
  model: AIModelName;
  category: string;
  style?: string;
  count: number;
}
