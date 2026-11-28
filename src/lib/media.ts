// Media URL helpers — safe for server and client code (no secrets).
import type { MediaBucket, MediaRow, PublicImage, ImageDevice } from "@/lib/types";

const supabaseBase = () => (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
// Public base URL of the R2 bucket (r2.dev or a custom media domain). When set,
// every media link points there; files keep the same {bucket}/{path} key.
const mediaBase = () => (process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "").replace(/\/$/, "");

const encodePath = (path: string) => path.split("/").map(encodeURIComponent).join("/");

/** URL of a file stored in Supabase Storage (used by the Supabase provider). */
export function supabasePublicUrl(bucket: MediaBucket | string, path: string): string {
  return `${supabaseBase()}/storage/v1/object/public/${bucket}/${encodePath(path)}`;
}

export function publicMediaUrl(bucket: MediaBucket | string, path: string): string {
  const base = mediaBase();
  return base ? `${base}/${bucket}/${encodePath(path)}` : supabasePublicUrl(bucket, path);
}

export function mediaUrl(media: Pick<MediaRow, "bucket" | "path"> | null | undefined): string | null {
  return media ? publicMediaUrl(media.bucket, media.path) : null;
}

export function toPublicImage(
  media: MediaRow,
  extra: { caption?: string | null; device?: ImageDevice; fallbackAlt?: string } = {},
): PublicImage {
  return {
    id: media.id,
    url: publicMediaUrl(media.bucket, media.path),
    width: media.width,
    height: media.height,
    alt: media.alt || extra.caption || extra.fallbackAlt || "",
    caption: extra.caption ?? null,
    device: extra.device ?? "desktop",
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Magic-number check so a renamed file can't pose as an image/video. */
export function sniffMime(bytes: Uint8Array): string | null {
  const b = (i: number) => bytes[i];
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes.length >= 3 && b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && b(0) === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (bytes.length >= 6 && ascii(0, 3) === "GIF") return "image/gif";
  if (bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (bytes.length >= 4 && b(0) === 0 && b(1) === 0 && b(2) === 1 && b(3) === 0) return "image/x-icon";
  if (bytes.length >= 12 && ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12);
    if (brand === "avif" || brand === "avis") return "image/avif";
    return "video/mp4"; // isom, mp41, mp42, avc1, iso2, M4V , qt …
  }
  return null;
}
