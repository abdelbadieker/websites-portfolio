import "server-only";
import type { MediaBucket } from "@/lib/types";
import { supabaseStorage } from "./supabase";

/**
 * Storage provider abstraction. The app only talks to this interface, so the
 * media backend can move (e.g. to Cloudflare R2 / S3) by adding a provider
 * file and switching STORAGE_PROVIDER — no UI or database changes needed.
 * Database rows keep only { bucket, path }; files never go in Postgres.
 */
export interface StorageProvider {
  readonly name: string;
  /** Pre-signed URL the browser uploads to directly (bypasses the app server body limit). */
  createSignedUpload(bucket: MediaBucket, path: string): Promise<{ uploadUrl: string; token: string }>;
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
    default:
      throw new Error(`Unknown STORAGE_PROVIDER "${provider}"`);
  }
}

export const UPLOAD_LIMITS = {
  images: {
    maxBytes: 10 * 1024 * 1024,
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/x-icon", "image/vnd.microsoft.icon"],
  },
  videos: {
    maxBytes: Number(process.env.VIDEO_MAX_MB || process.env.NEXT_PUBLIC_VIDEO_MAX_MB || 50) * 1024 * 1024,
    mimeTypes: ["video/mp4"],
  },
} as const;
