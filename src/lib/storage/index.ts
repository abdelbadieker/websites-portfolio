import "server-only";
import type { MediaBucket } from "@/lib/types";
import { supabaseStorage } from "./supabase";
import { r2Storage } from "./r2";

/**
 * Storage provider abstraction. The app only talks to this interface, so the
 * media backend can move by adding a provider file and switching
 * STORAGE_PROVIDER — no UI or database changes needed.
 * Database rows keep only { bucket, path }; files never go in Postgres.
 *
 *   STORAGE_PROVIDER=supabase  Supabase Storage (Free plan: 50 MB per file)
 *   STORAGE_PROVIDER=r2        Cloudflare R2 (up to ~5 GB per file, free egress)
 */
export interface StorageProvider {
  readonly name: string;
  /**
   * Pre-signed URL the browser uploads to directly (bypasses the app server
   * body limit). `mode` tells the browser how to send the file:
   * "form" = multipart form (Supabase), "raw" = file bytes as the PUT body (S3/R2).
   */
  createSignedUpload(bucket: MediaBucket, path: string): Promise<{ uploadUrl: string; token: string; mode: "form" | "raw" }>;
  /** Object metadata as recorded by the store (authoritative size / type). */
  stat(bucket: MediaBucket, path: string): Promise<{ size: number; contentType: string } | null>;
  /** Read the first bytes of an object (magic-number validation). */
  head(bucket: MediaBucket, path: string, bytes: number): Promise<Uint8Array | null>;
  remove(bucket: MediaBucket, paths: string[]): Promise<void>;
}

export function getStorage(): StorageProvider {
  const provider = process.env.STORAGE_PROVIDER ?? "supabase";
  switch (provider) {
    case "supabase":
      return supabaseStorage;
    case "r2":
      return r2Storage;
    default:
      throw new Error(`Unknown STORAGE_PROVIDER "${provider}"`);
  }
}

const MB = 1024 * 1024;

export const UPLOAD_LIMITS = {
  images: {
    maxBytes: Number(process.env.IMAGE_MAX_MB || process.env.NEXT_PUBLIC_IMAGE_MAX_MB || 10) * MB,
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/x-icon", "image/vnd.microsoft.icon"],
  },
  videos: {
    maxBytes: Number(process.env.VIDEO_MAX_MB || process.env.NEXT_PUBLIC_VIDEO_MAX_MB || 50) * MB,
    mimeTypes: ["video/mp4"],
  },
} as const;
