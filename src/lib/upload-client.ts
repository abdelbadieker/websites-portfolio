"use client";

// Browser-side upload helper: validates, asks the server for a signed URL,
// uploads directly to storage with real progress events, then registers the
// file in the media library (server re-validates everything).
import { createUploadTarget, registerUploadedMedia } from "@/lib/actions/uploads";
import type { MediaFolder, MediaRow } from "@/lib/types";

export const CLIENT_LIMITS = {
  images: { maxMB: Number(process.env.NEXT_PUBLIC_IMAGE_MAX_MB || 10), accept: "image/jpeg,image/png,image/webp,image/avif,image/gif,image/x-icon,image/vnd.microsoft.icon" },
  videos: { maxMB: Number(process.env.NEXT_PUBLIC_VIDEO_MAX_MB || 50), accept: "video/mp4" },
} as const;

export interface UploadOptions {
  bucket: "images" | "videos";
  folder: MediaFolder;
  alt?: string;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

/** Pixel size of an image, or of a video (read from its metadata, no full decode). */
async function mediaSize(file: File): Promise<{ width: number; height: number } | null> {
  if (file.type.startsWith("video/")) {
    const url = URL.createObjectURL(file);
    try {
      return await new Promise((resolve) => {
        const v = document.createElement("video");
        v.preload = "metadata";
        v.onloadedmetadata = () => resolve(v.videoWidth && v.videoHeight ? { width: v.videoWidth, height: v.videoHeight } : null);
        v.onerror = () => resolve(null);
        setTimeout(() => resolve(null), 8000);
        v.src = url;
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  if (!file.type.startsWith("image/") || file.type.includes("icon")) return null;
  try {
    const bmp = await createImageBitmap(file);
    const size = { width: bmp.width, height: bmp.height };
    bmp.close();
    return size;
  } catch {
    return null;
  }
}

/**
 * PUT the file to the presigned URL with real progress events.
 * mode "form": Supabase Storage (multipart form + apikey header)
 * mode "raw":  S3 / Cloudflare R2 (file bytes as the body, Content-Type set)
 */
function putWithProgress(
  url: string,
  file: File,
  mode: "form" | "raw",
  onProgress?: (p: number) => void,
  signal?: AbortSignal,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    if (mode === "form") {
      const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      if (key) xhr.setRequestHeader("apikey", key);
      xhr.setRequestHeader("x-upsert", "false");
    } else {
      xhr.setRequestHeader("Content-Type", file.type);
      // Keys are unique (UUID), so files never change: let browsers/CDN cache them for a year.
      xhr.setRequestHeader("Cache-Control", "public, max-age=31536000, immutable");
    }
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else {
        let msg = `فشل الرفع (${xhr.status})`;
        try {
          const body = JSON.parse(xhr.responseText);
          if (body?.message) msg += `: ${body.message}`;
        } catch {
          /* ignore */
        }
        reject(new Error(msg));
      }
    };
    xhr.onerror = () => reject(new Error("انقطع الاتصال أثناء الرفع"));
    xhr.onabort = () => reject(new Error("تم إلغاء الرفع"));
    signal?.addEventListener("abort", () => xhr.abort());
    if (mode === "raw") {
      xhr.send(file);
      return;
    }
    const body = new FormData();
    body.append("cacheControl", "31536000");
    body.append("", file);
    xhr.send(body);
  });
}

export async function uploadFile(file: File, opts: UploadOptions): Promise<MediaRow> {
  const limit = CLIENT_LIMITS[opts.bucket];
  const allowed = limit.accept.split(",");
  if (!allowed.includes(file.type)) {
    throw new Error(opts.bucket === "videos" ? "يجب أن يكون الفيديو بصيغة MP4" : "صيغة الصورة غير مدعومة");
  }
  if (file.size > limit.maxMB * 1024 * 1024) {
    throw new Error(`الحد الأقصى لحجم الملف هو ${limit.maxMB} MB`);
  }
  const dims = await mediaSize(file);
  const target = await createUploadTarget({ bucket: opts.bucket, folder: opts.folder, mimeType: file.type, size: file.size });
  if (!target.ok || !target.data) throw new Error(target.ok ? "تعذر تجهيز الرفع" : target.error);

  opts.onProgress?.(0);
  await putWithProgress(target.data.uploadUrl, file, target.data.mode, opts.onProgress, opts.signal);

  const reg = await registerUploadedMedia({
    bucket: opts.bucket,
    path: target.data.path,
    folder: opts.folder,
    alt: opts.alt ?? file.name.replace(/\.[^.]+$/, ""),
    width: dims?.width ?? null,
    height: dims?.height ?? null,
  });
  if (!reg.ok || !reg.data) throw new Error(reg.ok ? "تعذر تسجيل الملف" : reg.error);
  opts.onProgress?.(100);
  return reg.data;
}
