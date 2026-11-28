"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireAdmin, actionError, type ActionResult } from "@/lib/auth";
import { getStorage, UPLOAD_LIMITS } from "@/lib/storage";
import { sniffMime } from "@/lib/media";
import { createSessionClient } from "@/lib/supabase/server";
import { MEDIA_FOLDERS, type MediaRow } from "@/lib/types";

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
  "video/mp4": "mp4",
};

const targetSchema = z.object({
  bucket: z.enum(["images", "videos"]),
  folder: z.enum(MEDIA_FOLDERS),
  mimeType: z.string().max(100),
  size: z.number().int().positive(),
});

/**
 * Step 1 of an upload: an administrator asks for a one-time signed URL.
 * The browser then PUTs the file straight to storage (with progress), so
 * large videos never pass through the app server.
 */
export async function createUploadTarget(
  input: z.input<typeof targetSchema>,
): Promise<ActionResult<{ uploadUrl: string; path: string; mode: "form" | "raw" }>> {
  try {
    await requireAdmin();
    const { bucket, folder, mimeType, size } = targetSchema.parse(input);
    const limits = UPLOAD_LIMITS[bucket];
    if (!(limits.mimeTypes as readonly string[]).includes(mimeType)) {
      return { ok: false, error: bucket === "videos" ? "صيغة الفيديو غير مدعومة — استخدم MP4" : "صيغة الصورة غير مدعومة (JPG, PNG, WebP, AVIF, GIF)" };
    }
    if (size > limits.maxBytes) {
      return { ok: false, error: `حجم الملف يتجاوز الحد المسموح (${Math.round(limits.maxBytes / 1024 / 1024)} MB)` };
    }
    const now = new Date();
    const path = `${folder}/${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${EXT[mimeType]}`;
    const { uploadUrl, mode } = await getStorage().createSignedUpload(bucket, path);
    return { ok: true, data: { uploadUrl, path, mode } };
  } catch (err) {
    return actionError(err);
  }
}

const registerSchema = z.object({
  bucket: z.enum(["images", "videos"]),
  path: z.string().regex(/^[a-z]+\/\d{4}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|avif|gif|ico|mp4)$/),
  folder: z.enum(MEDIA_FOLDERS),
  alt: z.string().max(300).optional().nullable(),
  width: z.number().int().positive().max(20000).optional().nullable(),
  height: z.number().int().positive().max(20000).optional().nullable(),
});

/**
 * Step 2: after the browser finished uploading, verify the stored object
 * (real size, declared type AND magic bytes) and record it in the library.
 * Invalid files are deleted from storage immediately.
 */
export async function registerUploadedMedia(input: z.input<typeof registerSchema>): Promise<ActionResult<MediaRow>> {
  try {
    const admin = await requireAdmin();
    const v = registerSchema.parse(input);
    if (!v.path.startsWith(`${v.folder}/`)) return { ok: false, error: "مسار غير صالح" };

    const storage = getStorage();
    const stat = await storage.stat(v.bucket, v.path);
    if (!stat) return { ok: false, error: "لم يتم العثور على الملف بعد الرفع — أعد المحاولة" };

    const limits = UPLOAD_LIMITS[v.bucket];
    const head = await storage.head(v.bucket, v.path, 32);
    const sniffed = head ? sniffMime(head) : null;
    const declared = stat.contentType === "image/vnd.microsoft.icon" ? "image/x-icon" : stat.contentType;
    const valid =
      stat.size > 0 &&
      stat.size <= limits.maxBytes &&
      (limits.mimeTypes as readonly string[]).includes(stat.contentType) &&
      sniffed !== null &&
      sniffed === declared;
    if (!valid) {
      await storage.remove(v.bucket, [v.path]).catch(() => undefined);
      return { ok: false, error: "الملف غير صالح أو لا يطابق نوعه المعلن، وتم حذفه" };
    }

    const supabase = await createSessionClient();
    const { data, error } = await supabase
      .from("media")
      .insert({
        bucket: v.bucket,
        path: v.path,
        kind: v.bucket === "videos" ? "video" : "image",
        mime_type: declared,
        size_bytes: stat.size,
        width: v.width ?? null,
        height: v.height ?? null,
        alt: v.alt?.trim() || null,
        folder: v.folder,
        created_by: admin.userId,
      })
      .select("*")
      .single();
    if (error) throw error;
    return { ok: true, data: data as MediaRow };
  } catch (err) {
    return actionError(err);
  }
}
