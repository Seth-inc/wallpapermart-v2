/**
 * Cloudflare R2 storage provider (S3-compatible).
 *
 * Storage keys mirror the local convention (`uploads/{variant}/{filename}`)
 * so switching providers never changes application logic. All calls go
 * through the S3-compatible R2 endpoint with SigV4 signing.
 *
 * Env (required when STORAGE_PROVIDER=r2):
 *   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME
 * Recommended:
 *   R2_PUBLIC_BASE_URL — public/CDN base (e.g. https://cdn.wallpapermart.com);
 *   when absent, getUrl() returns bare paths and health reports degraded.
 */
import path from "node:path";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import type { StorageProvider } from "./types";
import { getConfig } from "@/lib/config";

const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";

function contentTypeFor(key: string): string {
  switch (path.extname(key).toLowerCase()) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".avif":
      return "image/avif";
    case ".svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}

/** Strip a leading slash so keys are bucket-relative (S3 forbids leading `/`). */
function normalizeKey(storagePath: string): string {
  const normalized = storagePath.replace(/\\/g, "/");
  return normalized.startsWith("/") ? normalized.slice(1) : normalized;
}

let cachedClient: S3Client | null = null;

function getClient(): S3Client {
  if (!cachedClient) {
    const r2 = getConfig().storage.r2;
    if (!r2.accountId || !r2.accessKeyId || !r2.secretAccessKey) {
      throw new Error(
        "R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY are required when STORAGE_PROVIDER=r2",
      );
    }
    cachedClient = new S3Client({
      region: "auto",
      endpoint: `https://${r2.accountId}.r2.cloudflarestorage.com`,
      forcePathStyle: true,
      credentials: {
        accessKeyId: r2.accessKeyId,
        secretAccessKey: r2.secretAccessKey,
      },
    });
  }
  return cachedClient;
}

export class R2Provider implements StorageProvider {
  async save(buffer: Buffer, storagePath: string): Promise<string> {
    const key = normalizeKey(storagePath);
    const bucketName = getConfig().storage.r2.bucketName;

    await getClient().send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: buffer,
        ContentType: contentTypeFor(key),
        CacheControl: IMMUTABLE_CACHE,
      }),
    );

    return this.getUrl(key);
  }

  /**
   * Read a stored object's bytes. Accepts the public URL (CDN base
   * stripped) or a bare key.
   */
  async get(url: string): Promise<Buffer> {
    const base = getConfig().storage.r2.publicBaseUrl;
    let key = url.replace(/\\/g, "/");
    if (base && key.startsWith(base.replace(/\/$/, "") + "/")) {
      key = key.slice(base.replace(/\/$/, "").length + 1);
    }
    key = key.startsWith("/") ? key.slice(1) : key;

    const bucketName = getConfig().storage.r2.bucketName;
    const response = await getClient().send(
      new GetObjectCommand({ Bucket: bucketName, Key: key }),
    );
    if (!response.Body) throw new Error(`Object ${key} has no body`);
    return Buffer.from(await response.Body.transformToByteArray());
  }

  async delete(filePath: string): Promise<void> {
    const key = normalizeKey(filePath);
    const bucketName = getConfig().storage.r2.bucketName;

    try {
      await getClient().send(
        new DeleteObjectCommand({ Bucket: bucketName, Key: key }),
      );
    } catch {
      // idempotent — object already gone
    }
  }

  getUrl(storagePath: string): string {
    const key = normalizeKey(storagePath);
    const base = getConfig().storage.r2.publicBaseUrl;
    if (!base) return `/${key}`;
    return `${base.replace(/\/$/, "")}/${key}`;
  }

  async probe(): Promise<void> {
    const bucketName = getConfig().storage.r2.bucketName;
    const key = `.health/${Date.now()}-probe`;

    await getClient().send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: Buffer.from("ok"),
        ContentType: "text/plain",
      }),
    );
    await getClient().send(
      new DeleteObjectCommand({ Bucket: bucketName, Key: key }),
    );
  }
}
