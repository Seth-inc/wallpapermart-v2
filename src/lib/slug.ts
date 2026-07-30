import crypto from "node:crypto";

/**
 * Convert a string into a URL-friendly slug.
 *
 * Example:  "My Cool Wallpaper #2!" → "my-cool-wallpaper-2"
 */
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // remove non-word chars (except whitespace & hyphens)
    .replace(/[\s_]+/g, "-")  // whitespace/underscores to hyphens
    .replace(/-+/g, "-")      // collapse multiple hyphens
    .replace(/^-+|-+$/g, ""); // strip leading/trailing hyphens
}

/**
 * Generate a unique slug by appending a short random suffix.
 *
 * The suffix is 6 URL-safe characters from `crypto.randomUUID()`.
 * Collision probability is negligible, but callers should catch
 * unique-constraint violations and retry (see MAX_RETRIES below).
 */
export function generateUniqueSlug(title: string): string {
  const base = generateSlug(title);
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6);
  return `${base}-${suffix}`;
}

/** Maximum retry attempts on slug collision */
export const SLUG_MAX_RETRIES = 3;

/**
 * Attempt to generate a slug without collision.
 *
 * Usage (inside a route handler that catches DB errors):
 *
 *   for (let i = 0; i < SLUG_MAX_RETRIES; i++) {
 *     try {
 *       const slug = generateUniqueSlug(title);
 *       await db.insert(...).values({ slug, ... });
 *       break;
 *     } catch (err) {
 *       if (i === SLUG_MAX_RETRIES - 1) throw err;
 *       // else loop and try a new slug
 *     }
 *   }
 */
