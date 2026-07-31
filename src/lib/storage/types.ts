/**
 * Storage Provider Interface
 *
 * Abstracts file storage so the rest of the application never depends on
 * the filesystem, S3, R2, or any other storage backend directly.
 *
 * To swap backends (e.g. local → Cloudflare R2 in Phase 2), implement
 * this interface and update the factory in index.ts — zero business-logic
 * changes required.
 */

export interface StorageProvider {
  /**
   * Save a file buffer to the given path (relative to the storage root).
   * Returns the public URL the file is accessible at.
   */
  save(buffer: Buffer, path: string): Promise<string>;

  /**
   * Delete a file by its public URL or storage-relative path.
   * No-op if the file does not exist (idempotent).
   */
  delete(path: string): Promise<void>;

  /**
   * Return the public URL for a storage-relative path.
   * For local storage this is the path itself; for cloud storage
   * it may return a signed / CDN URL.
   */
  getUrl(path: string): string;

  /**
   * Fetch a stored file's bytes by its public URL (or storage-relative
   * path). Used for streaming downloads and on-the-fly format conversion.
   * Throws when the file does not exist.
   */
  get(url: string): Promise<Buffer>;

  /**
   * Optional connectivity/read-write probe used by the health check.
   * Implemented by providers that can verify themselves; the health report
   * marks storage "degraded" when absent rather than failing hard.
   */
  probe?(): Promise<void>;
}
