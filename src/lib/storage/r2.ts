import "server-only";
import { AwsClient } from "aws4fetch";
import type { MediaBucket } from "@/lib/types";
import type { StorageProvider } from "./index";

/**
 * Cloudflare R2 (S3-compatible) provider.
 * One R2 bucket holds every file; the app's logical bucket ("images" /
 * "videos") becomes the first path segment, e.g. images/projects/2026-11/x.webp.
 * Uploads go browser → R2 with a short-lived presigned PUT URL, so large
 * videos (up to ~5 GB per file) never pass through the web server.
 * Visitors download from the public bucket URL (NEXT_PUBLIC_MEDIA_BASE_URL);
 * R2 has no egress fees.
 */
function config() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error("R2 storage is not configured (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET).");
  }
  return { accountId, accessKeyId, secretAccessKey, bucket };
}

let client: AwsClient | null = null;
function aws() {
  const c = config();
  client ??= new AwsClient({ accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey, service: "s3", region: "auto" });
  return client;
}

export function r2ObjectKey(bucket: MediaBucket | string, path: string) {
  return `${bucket}/${path}`;
}

function objectUrl(bucket: MediaBucket, path: string) {
  const { accountId, bucket: r2Bucket } = config();
  const key = r2ObjectKey(bucket, path).split("/").map(encodeURIComponent).join("/");
  return `https://${r2Bucket}.${accountId}.r2.cloudflarestorage.com/${key}`;
}

export const r2Storage: StorageProvider = {
  name: "r2",

  async createSignedUpload(bucket, path) {
    const url = new URL(objectUrl(bucket, path));
    url.searchParams.set("X-Amz-Expires", "3600"); // 1 hour — enough for a large video on a slow line
    const signed = await aws().sign(new Request(url, { method: "PUT" }), { aws: { signQuery: true } });
    return { uploadUrl: signed.url, token: "", mode: "raw" };
  },

  async stat(bucket, path) {
    const res = await aws().fetch(objectUrl(bucket, path), { method: "HEAD" });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`R2 HEAD failed (${res.status})`);
    return {
      size: Number(res.headers.get("content-length") ?? 0),
      contentType: (res.headers.get("content-type") ?? "").split(";")[0].trim(),
    };
  },

  async head(bucket, path, bytes) {
    const res = await aws().fetch(objectUrl(bucket, path), { headers: { Range: `bytes=0-${bytes - 1}` } });
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer()).slice(0, bytes);
  },

  async remove(bucket, paths) {
    await Promise.all(
      paths.map(async (p) => {
        const res = await aws().fetch(objectUrl(bucket, p), { method: "DELETE" });
        if (!res.ok && res.status !== 404) throw new Error(`R2 DELETE failed (${res.status})`);
      }),
    );
  },
};
