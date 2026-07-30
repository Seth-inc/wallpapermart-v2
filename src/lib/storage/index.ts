import type { StorageProvider } from "./types";
import { LocalStorageProvider } from "./LocalStorageProvider";

/**
 * Single storage-provider instance for the application.
 *
 * Behaviour is controlled by the `STORAGE_PROVIDER` environment variable:
 *   - `"local"` (default) → LocalStorageProvider
 *   - Future: `"r2"`      → CloudflareR2Provider
 *   - Future: `"s3"`      → S3Provider
 *
 * Import `storage` from this module; never instantiate a provider directly.
 */
function createProvider(): StorageProvider {
  const kind = (process.env.STORAGE_PROVIDER ?? "local").toLowerCase();

  switch (kind) {
    // case "r2": return new CloudflareR2Provider();
    // case "s3": return new S3Provider();
    default:
      return new LocalStorageProvider();
  }
}

export const storage: StorageProvider = createProvider();
