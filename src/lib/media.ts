/**
 * Centralized media manifest & URL resolver for Vercel Blob–backed portfolio assets.
 *
 * Designed for seamless evolution into a database-driven custom dashboard:
 * - Already-absolute URLs (e.g. freshly uploaded Vercel Blob URLs saved in Postgres)
 *   are returned as-is.
 * - Logical keys resolve to `${NEXT_PUBLIC_BLOB_BASE_URL}/${blobPath}` when Vercel Blob
 *   is configured, and fall back cleanly to local `/images/...` during offline dev.
 */

export interface MediaAssetEntry {
  /** Logical key in Vercel Blob store (without leading slash) */
  blobPath: string;
  /** Local fallback path inside /public */
  localPath: string;
}

export const PORTFOLIO_MEDIA = {
  portrait: {
    blobPath: "portfolio/profile/aakash-portrait.jpg",
    localPath: "/images/aakash-portrait.jpg",
  },
  projectHardware: {
    blobPath: "portfolio/projects/project-hardware.jpg",
    localPath: "/images/project-hardware.jpg?v=3",
  },
  projectStyleout: {
    blobPath: "portfolio/projects/project-styleout.jpg",
    localPath: "/images/project-styleout.jpg?v=2",
  },
  projectRepday: {
    blobPath: "portfolio/projects/project-repday.jpg",
    localPath: "/images/project-repday.jpg?v=2",
  },
  projectAgent: {
    blobPath: "portfolio/projects/project-agent.jpg",
    localPath: "/images/project-agent.jpg?v=2",
  },
  projectRag: {
    blobPath: "portfolio/projects/project-rag.jpg",
    localPath: "/images/project-rag.jpg",
  },
} as const satisfies Record<string, MediaAssetEntry>;

export type PortfolioMediaKey = keyof typeof PORTFOLIO_MEDIA;

function getBlobBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_BLOB_BASE_URL?.trim() ?? "";
  return raw.replace(/\/+$/, "");
}

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogv)(?:[?#].*)?$/i;

/**
 * Returns true if a media URL points to a supported web video file.
 */
export function isVideoMediaUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return VIDEO_EXT_RE.test(url.trim());
}

/**
 * Resolves either a known PortfolioMediaKey OR an arbitrary URL/path
 * (e.g. a full Vercel Blob URL returned from a future CMS/dashboard database).
 */
export function resolveMediaUrl(keyOrUrl: PortfolioMediaKey | string): string {
  if (/^https?:\/\//i.test(keyOrUrl)) {
    return keyOrUrl;
  }

  const base = getBlobBaseUrl();

  if (keyOrUrl in PORTFOLIO_MEDIA) {
    const entry = PORTFOLIO_MEDIA[keyOrUrl as PortfolioMediaKey];
    return base ? `${base}/${entry.blobPath}` : entry.localPath;
  }

  if (base && !keyOrUrl.startsWith("/")) {
    return `${base}/${keyOrUrl}`;
  }

  return keyOrUrl;
}
