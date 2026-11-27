"use server";

import { z } from "zod";
import { requireAdmin, actionError, type ActionResult } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { getStorage } from "@/lib/storage";
import { publicMediaUrl } from "@/lib/media";
import { revalidateSite } from "@/lib/revalidate";
import { getMedia, getMediaUsage, listMedia, type MediaUsage } from "@/lib/data/admin";
import { MEDIA_FOLDERS, type MediaRow } from "@/lib/types";
import { revalidateAdmin } from "./helpers";

const id = z.uuid("معرّف غير صالح");

const pickerSchema = z.object({
  kind: z.enum(["image", "video"]).nullable().optional(),
  folder: z.enum(MEDIA_FOLDERS).nullable().optional(),
  q: z.string().max(80).nullable().optional(),
  page: z.number().int().min(1).max(1000).optional(),
});

/** Media list for the picker modal (client components). */
export async function listMediaForPicker(
  input: z.input<typeof pickerSchema>,
): Promise<ActionResult<{ items: MediaRow[]; total: number; page: number; pageSize: number }>> {
  try {
    await requireAdmin();
    const f = pickerSchema.parse(input);
    const data = await listMedia({ kind: f.kind ?? null, folder: f.folder ?? null, q: f.q ?? null, page: f.page ?? 1 }, undefined, 36);
    return { ok: true, data };
  } catch (err) {
    return actionError(err);
  }
}

const updateSchema = z.object({
  id,
  alt: z.string().trim().max(300, "النص البديل طويل جداً"),
  folder: z.enum(MEDIA_FOLDERS),
});

export async function updateMedia(input: z.input<typeof updateSchema>): Promise<ActionResult<MediaRow>> {
  try {
    await requireAdmin();
    const v = updateSchema.parse(input);
    const supabase = await createSessionClient();
    const { data, error } = await supabase
      .from("media")
      .update({ alt: v.alt || null, folder: v.folder })
      .eq("id", v.id)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    if (!data) return { ok: false, error: "الملف غير موجود" };
    revalidateAdmin();
    revalidateSite(); // alt text appears on public pages
    return { ok: true, data: data as MediaRow, message: "تم حفظ بيانات الملف" };
  } catch (err) {
    return actionError(err);
  }
}

export async function getMediaUsageAction(mediaId: string): Promise<ActionResult<MediaUsage[]>> {
  try {
    await requireAdmin();
    const media = await getMedia(id.parse(mediaId));
    if (!media) return { ok: false, error: "الملف غير موجود" };
    return { ok: true, data: await getMediaUsage(media) };
  } catch (err) {
    return actionError(err);
  }
}

/** Delete a file only when nothing uses it (checked on the server). */
export async function deleteMedia(mediaId: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const media = await getMedia(id.parse(mediaId));
    if (!media) return { ok: false, error: "الملف غير موجود أو تم حذفه مسبقاً" };
    const usage = await getMediaUsage(media);
    if (usage.length > 0) {
      return { ok: false, error: `لا يمكن حذف الملف لأنه مستخدم في: ${usage.map((u) => u.label).join("، ")}` };
    }
    await getStorage().remove(media.bucket, [media.path]);
    const supabase = await createSessionClient();
    const { error } = await supabase.from("media").delete().eq("id", media.id);
    if (error) throw error;
    revalidateAdmin();
    return { ok: true, message: "تم حذف الملف" };
  } catch (err) {
    return actionError(err);
  }
}

const replaceSchema = z.object({ oldId: id, newId: id });

/**
 * Replace a file everywhere: the browser uploads the new file first (normal
 * upload flow), then every reference is repointed from old → new and the old
 * object + row are deleted.
 */
export async function replaceMedia(input: z.input<typeof replaceSchema>): Promise<ActionResult<MediaRow>> {
  try {
    const admin = await requireAdmin();
    const { oldId, newId } = replaceSchema.parse(input);
    if (oldId === newId) return { ok: false, error: "الملف الجديد مطابق للقديم" };
    const supabase = await createSessionClient();
    const [oldMedia, newMedia] = await Promise.all([getMedia(oldId, supabase), getMedia(newId, supabase)]);
    if (!oldMedia || !newMedia) return { ok: false, error: "تعذر العثور على أحد الملفين" };
    if (oldMedia.kind !== newMedia.kind) {
      return { ok: false, error: oldMedia.kind === "image" ? "يجب استبدال الصورة بصورة" : "يجب استبدال الفيديو بفيديو" };
    }

    // Keep the library metadata of the original file.
    const { error: metaErr } = await supabase
      .from("media")
      .update({ alt: oldMedia.alt ?? newMedia.alt, folder: oldMedia.folder })
      .eq("id", newId);
    if (metaErr) throw metaErr;

    const steps = await Promise.all([
      supabase.from("project_images").update({ media_id: newId }).eq("media_id", oldId),
      supabase.from("projects").update({ cover_media_id: newId }).eq("cover_media_id", oldId),
      supabase.from("promo_video").update({ video_media_id: newId, updated_by: admin.userId }).eq("video_media_id", oldId),
      supabase.from("promo_video").update({ poster_media_id: newId, updated_by: admin.userId }).eq("poster_media_id", oldId),
    ]);
    for (const s of steps) if (s.error) throw s.error;

    // Settings store public URLs (logo / favicon) in both draft and published copies.
    const oldUrl = publicMediaUrl(oldMedia.bucket, oldMedia.path);
    const newUrl = publicMediaUrl(newMedia.bucket, newMedia.path);
    const { data: cfg, error: cfgErr } = await supabase
      .from("site_config")
      .select("draft, published")
      .eq("key", "settings")
      .maybeSingle();
    if (cfgErr) throw cfgErr;
    if (cfg) {
      const swap = (obj: unknown) => {
        if (!obj || typeof obj !== "object") return { value: obj, changed: false };
        const copy = { ...(obj as Record<string, unknown>) };
        let changed = false;
        for (const k of ["logoUrl", "faviconUrl"]) {
          if (copy[k] === oldUrl) {
            copy[k] = newUrl;
            changed = true;
          }
        }
        return { value: copy, changed };
      };
      const d = swap(cfg.draft);
      const p = swap(cfg.published);
      if (d.changed || p.changed) {
        const patch: Record<string, unknown> = {};
        if (d.changed) patch.draft = d.value;
        if (p.changed) patch.published = p.value;
        const { error } = await supabase.from("site_config").update(patch).eq("key", "settings");
        if (error) throw error;
      }
    }

    // Nothing should point at the old file any more — verify, then delete it.
    const remaining = await getMediaUsage(oldMedia, supabase);
    if (remaining.length > 0) {
      return { ok: false, error: "تم الاستبدال جزئياً؛ ما زال الملف القديم مستخدماً ولم يُحذف" };
    }
    await getStorage().remove(oldMedia.bucket, [oldMedia.path]);
    const { error: delErr } = await supabase.from("media").delete().eq("id", oldId);
    if (delErr) throw delErr;

    const fresh = await getMedia(newId, supabase);
    revalidateAdmin();
    revalidateSite();
    return { ok: true, data: fresh ?? newMedia, message: "تم استبدال الملف وتحديث كل الأماكن التي تستخدمه" };
  } catch (err) {
    return actionError(err);
  }
}
