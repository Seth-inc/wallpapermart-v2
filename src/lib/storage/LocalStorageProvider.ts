import fs from "node:fs";
import path from "node:path";
import type { StorageProvider } from "./types";

/**
 * Local filesystem storage provider.
 *
 * Files are stored under `public/uploads/` so Next.js serves them
 * statically at `/uploads/...`.
 *
 * Directory structure:
 *   public/uploads/original/{filename}     — full-resolution upload
 *   public/uploads/thumb/{filename}        — (Phase 2)
 *   public/uploads/mobile/{filename}       — (Phase 2)
 *   public/uploads/desktop/{filename}      — (Phase 2)
 */

const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

export class LocalStorageProvider implements StorageProvider {
  /**
   * Save a buffer to `public/uploads/{variant}/{filename}`.
   *
   * Variants aren't generated in Phase 1, but the path convention
   * is established so adding them later requires no API changes.
   * Callers always save to "original" and the other variant paths
   * are prepared for Phase 2 image-processing pipelines.
   */
  async save(buffer: Buffer, storagePath: string): Promise<string> {
    const absolutePath = path.join(UPLOAD_ROOT, storagePath);
    const dir = path.dirname(absolutePath);

    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(absolutePath, buffer);

    return this.getUrl(storagePath);
  }

  /**
   * Delete a file. Accepts either the public URL (e.g. `/uploads/original/x.jpg`)
   * or a storage-relative path (`uploads/original/x.jpg`).
   */
  async delete(filePath: string): Promise<void> {
    const relativePath = filePath.startsWith("/") ? filePath.slice(1) : filePath;
    const absolutePath = path.join(process.cwd(), "public", relativePath);

    try {
      fs.unlinkSync(absolutePath);
    } catch {
      // idempotent — file already gone
    }
  }

  /**
   * For local storage the public URL is simply the path prefixed with `/`.
   */
  getUrl(storagePath: string): string {
    const normalized = storagePath.replace(/\\/g, "/");
    return normalized.startsWith("/") ? normalized : `/${normalized}`;
  }

  /**
   * Read a stored file's bytes. Accepts a public URL (`/uploads/...`) or a
   * storage-relative path (`uploads/...`).
   */
  async get(url: string): Promise<Buffer> {
    const relative = url.startsWith("/") ? url.slice(1) : url;
    const absolutePath = path.join(process.cwd(), "public", relative);
    return fs.readFileSync(absolutePath);
  }

  /**
   * Write + delete a marker file to verify the upload root is writable.
   */
  async probe(): Promise<void> {
    const marker = path.join(UPLOAD_ROOT, ".health-probe");
    fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
    fs.writeFileSync(marker, "ok");
    fs.unlinkSync(marker);
  }
}
