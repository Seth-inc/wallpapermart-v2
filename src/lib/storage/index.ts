import type { StorageProvider } from "./types";
import { LocalStorageProvider } from "./LocalStorageProvider";
import { R2Provider } from "./R2Provider";

/**
 * Single storage-provider instance for the application.
 *
 * Behaviour is controlled by the `STORAGE_PROVIDER` environment variable:
 *   - `"local"` (default) → LocalStorageProvider
 *   - `"r2"`              → CloudflareR2Provider (S3-compatible)
 *
 * Import `storage` from this module; never instantiate a provider directly.
 */
function createProvider(): StorageProvider {
  const kind = (process.env.STORAGE_PROVIDER ?? "local").toLowerCase();

  switch (kind) {
    case "r2":
      return new R2Provider();
    case "s3":
      // Generic S3 is not implemented yet — same interface as R2 with a
      // different endpoint. Fail fast rather than silently storing locally.
      throw new Error(
        "STORAGE_PROVIDER=s3 is not implemented yet; use r2 or local",
      );
    default:
      return new LocalStorageProvider();
  }
}

export const storage: StorageProvider = createProvider();
