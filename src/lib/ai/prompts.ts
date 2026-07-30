/**
 * Prompt templates and trend-based prompt builder for AI wallpaper generation.
 */

export const CUSTOM_STYLES = [
  "watercolor",
  "cyberpunk",
  "minimalist",
  "surreal",
  "photorealistic",
  "abstract",
  "fantasy",
  "vaporwave",
  "steampunk",
  "glitch",
  "oil painting",
  "digital art",
  "3D render",
  "cinematic",
  "anime",
];

const CATEGORY_TEMPLATES: Record<string, string[]> = {
  Nature: [
    "A breathtaking {style} landscape photograph of {topic}, dramatic lighting, 8K highly detailed",
    "Serene {style} nature scene featuring {topic}, golden hour, ultra realistic, professional photography",
  ],
  Abstract: [
    "Vibrant {style} abstract composition inspired by {topic}, fluid shapes, rich colors, 8K",
    "Mesmerizing {style} abstract artwork of {topic}, geometric patterns, deep colors, high detail",
  ],
  Space: [
    "Majestic {style} cosmic vista of {topic}, nebulae and stars, deep space, hyperrealistic 8K",
    "Beautiful {style} space scene featuring {topic}, glowing celestial bodies, rich purples and blues",
  ],
  Cities: [
    "Stunning {style} cityscape photograph of {topic}, architectural detail, dramatic sky, 8K",
    "Atmospheric {style} urban scene of {topic}, neon lights, reflection in rain, cinematic",
  ],
  Dark: [
    "Moody {style} dark composition featuring {topic}, dramatic shadows, subtle highlights, gothic atmosphere",
    "Elegant {style} dark wallpaper of {topic}, deep blacks, minimal lighting, AMOLED friendly",
  ],
  Anime: [
    "Beautiful {style} anime artwork of {topic}, vibrant colors, detailed background, cinematic composition",
    "Stunning {style} anime scene featuring {topic}, cel shaded, atmospheric, high quality illustration",
  ],
  Gaming: [
    "Epic {style} video game concept art of {topic}, dramatic lighting, detailed environment, 8K",
    "Immersive {style} game scene featuring {topic}, fantasy world, rich details, cinematic",
  ],
};

const TRENDING_TOPICS: Record<string, string[]> = {
  Nature: ["misty mountains", "aurora borealis", "tropical beach sunset", "enchanted forest", "volcanic landscape"],
  Space: ["distant galaxy", "ringed planet", "supernova remnant", "binary star system", "nebula clouds"],
  Cities: ["tokyo at night", "new york skyline", "neon alleyway", "futuristic metropolis", "european old town"],
  Abstract: ["flowing liquid", "geometric patterns", "fractal universe", "color explosion", "light refraction"],
  Dark: ["moonlit castle", "dark forest silhouette", "storm clouds", "shadowy mountains", "nocturnal city"],
  Anime: ["sakura sunset", "floating islands", "magical forest", "starry night train", "traditional shrine"],
};

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Build a prompt for AI wallpaper generation.
 *
 * @param category  Wallpaper category (Nature, Space, etc.)
 * @param style     Visual style (watercolor, cyberpunk, etc.) — random if omitted
 * @param topic     Specific subject — picked from trending topics if omitted
 * @returns         A fully-formed prompt string
 */
export function buildPrompt(
  category: string,
  style?: string,
  topic?: string,
): string {
  const templates = CATEGORY_TEMPLATES[category] ?? [
    "Beautiful {style} wallpaper featuring {topic}, high quality, 8K",
  ];

  const resolvedStyle = style ?? getRandomItem(CUSTOM_STYLES);
  const resolvedTopic =
    topic ?? getRandomItem(TRENDING_TOPICS[category] ?? ["stunning landscape"]);

  const template = getRandomItem(templates);
  return template
    .replace(/\{style\}/g, resolvedStyle)
    .replace(/\{topic\}/g, resolvedTopic);
}

/**
 * Return trending search topics from search_logs (picks top keywords).
 * Falls back to default topics if no search data is available.
 *
 * @param logs  Recent search log entries
 * @returns     Array of trending topic strings
 */
export function extractTrendingTopics(
  logs: { query: string; count?: number }[],
): string[] {
  const counts = new Map<string, number>();
  for (const log of logs) {
    const words = log.query
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2);
    for (const word of words) {
      counts.set(word, (counts.get(word) ?? 0) + (log.count ?? 1));
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => word);
}

/**
 * Suggest a resolution for a category (landscape vs portrait preferred).
 */
export function suggestResolution(category: string): { width: number; height: number } {
  const portraitCategories = ["Anime", "Dark", "Minimalist"];
  const isPortrait = portraitCategories.includes(category);
  return isPortrait
    ? { width: 1080, height: 1920 }
    : { width: 1920, height: 1080 };
}
