import "server-only";
import { del, list, put } from "@vercel/blob";

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export const ALLOWED_VIDEO_MIME_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

export const ALLOWED_PROJECT_MEDIA_MIME_TYPES = new Set([
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_VIDEO_MIME_TYPES,
]);

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

export type MediaFolder = "profile" | "projects";

/**
 * Checks whether a URL belongs to Vercel Blob storage so the future dashboard
 * only deletes managed Blob assets (never arbitrary external URLs or local paths).
 */
export function isVercelBlobUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

/**
 * Uploads a validated image File/Blob to the public Vercel Blob store.
 * Uses `addRandomSuffix: true` by default so replacing an image in the
 * dashboard immediately busts CDN/browser caches.
 */
export async function uploadPortfolioImage(
  file: File,
  folder: MediaFolder
): Promise<{ url: string; pathname: string; contentType: string }> {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    throw new Error(
      `Unsupported image type "${file.type}". Allowed: JPEG, PNG, WebP, AVIF.`
    );
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error(
      `Image exceeds max size of ${Math.round(MAX_IMAGE_BYTES / 1024 / 1024)} MB.`
    );
  }

  const safeName = sanitizeFilename(file.name || `upload-${Date.now()}.jpg`);
  const pathname = `portfolio/${folder}/${safeName}`;

  const blob = await put(pathname, file, {
    access: "public",
    addRandomSuffix: true,
    contentType: file.type,
  });

  return {
    url: blob.url,
    pathname: blob.pathname,
    contentType: blob.contentType,
  };
}

/**
 * Safely deletes an old Vercel Blob asset when replaced or removed in the dashboard.
 */
export async function deletePortfolioBlob(url: string): Promise<void> {
  if (!isVercelBlobUrl(url)) return;
  await del(url);
}

/**
 * Lists all uploaded portfolio media currently stored in Vercel Blob.
 */
export async function listPortfolioBlobs(prefix = "portfolio/") {
  const result = await list({ prefix });
  return result.blobs;
}
