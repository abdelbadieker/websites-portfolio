"use server";

import { z } from "zod";
import { requireAdmin, actionError, type ActionResult } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { getStorage } from "@/lib/storage";
import { revalidateSite } from "@/lib/revalidate";
import { getMedia, getMediaUsage } from "@/lib/data/admin";
import type { PromoVideoRow } from "@/lib/types";
import { invalid, revalidateAdmin } from "./helpers";

const videoSchema = z.object({
  video_media_id: z.uuid().nullable(),
  poster_media_id: z.uuid().nullable(),
  title: z.string().trim().max(160, "العنوان طويل جداً (160 حرفاً كحد أقصى)"),
  description: z.string().trim().max(1000, "الوصف طويل جداً (1000 حرف كحد أقصى)"),
  is_published: z.boolean(),
});

/** Remove a media file + row when nothing references it any more. Returns true if deleted. */
async function deleteIfUnused(mediaId: string | null): Promise<boolean> {
  if (!mediaId) return false;
  const supabase = await createSessionClient();
  const media = await getMedia(mediaId, supabase);
  if (!media) return false;
  const usage = await getMediaUsage(media, supabase);
  if (usage.length > 0) return false;
  await getStorage().remove(media.bucket, [media.path]);
  const { error } = await supabase.from("media").delete().eq("id", media.id);
  if (error) throw error;
  return true;
}

async function currentRow(): Promise<PromoVideoRow | null> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from("promo_video").select("*").eq("id", 1).maybeSingle();
  if (error) throw error;
  return (data as PromoVideoRow | null) ?? null;
}

/**
 * Save the promotional video settings. A newly uploaded video replaces the
 * previous one; the previous file is deleted from storage if unused elsewhere.
 */
export async function saveVideo(input: z.input<typeof videoSchema>): Promise<ActionResult<{ oldVideoDeleted: boolean }>> {
  try {
    const admin = await requireAdmin();
    const parsed = videoSchema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    const v = parsed.data;
    const supabase = await createSessionClient();

    if (v.video_media_id) {
      const m = await getMedia(v.video_media_id, supabase);
      if (!m || m.kind !== "video") return { ok: false, error: "ملف الفيديو غير موجود في المكتبة", fieldErrors: { video: "ملف غير صالح" } };
    }
    if (v.poster_media_id) {
      const m = await getMedia(v.poster_media_id, supabase);
      if (!m || m.kind !== "image") return { ok: false, error: "صورة الغلاف غير موجودة في المكتبة", fieldErrors: { poster: "صورة غير صالحة" } };
    }
    if (v.is_published && !v.video_media_id) {
      return { ok: false, error: "لا يمكن نشر الفيديو قبل رفع ملف فيديو" };
    }

    const before = await currentRow();
    const now = new Date().toISOString();
    const publishedAt = v.is_published ? (before?.is_published && before.published_at ? before.published_at : now) : null;
    const { error } = await supabase.from("promo_video").upsert(
      {
        id: 1,
        video_media_id: v.video_media_id,
        poster_media_id: v.poster_media_id,
        title: v.title || null,
        description: v.description || null,
        is_published: v.is_published,
        published_at: publishedAt,
        updated_by: admin.userId,
      },
      { onConflict: "id" },
    );
    if (error) throw error;

    let oldVideoDeleted = false;
    if (before?.video_media_id && before.video_media_id !== v.video_media_id) {
      oldVideoDeleted = await deleteIfUnused(before.video_media_id).catch((e) => {
        console.error("[admin/video] could not delete previous video", e);
        return false;
      });
    }

    revalidateAdmin();
    revalidateSite();
    return {
      ok: true,
      data: { oldVideoDeleted },
      message: v.is_published ? "تم حفظ الفيديو ونشره على الموقع" : "تم حفظ التغييرات (الفيديو غير منشور)",
    };
  } catch (err) {
    return actionError(err);
  }
}

/** Remove the promo video: unpublish, clear the reference, delete the file if unused. */
export async function deleteVideo(): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const before = await currentRow();
    if (!before?.video_media_id) return { ok: false, error: "لا يوجد فيديو لحذفه" };
    const supabase = await createSessionClient();
    const { error } = await supabase
      .from("promo_video")
      .update({ video_media_id: null, is_published: false, published_at: null, updated_by: admin.userId })
      .eq("id", 1);
    if (error) throw error;
    const deleted = await deleteIfUnused(before.video_media_id);
    revalidateAdmin();
    revalidateSite();
    return {
      ok: true,
      message: deleted ? "تم حذف الفيديو من الموقع ومن التخزين" : "تمت إزالة الفيديو من الموقع (الملف ما زال مستخدماً في مكان آخر)",
    };
  } catch (err) {
    return actionError(err);
  }
}

/** Delete an uploaded-but-unsaved video (e.g. the admin cancelled a replacement). */
export async function discardPendingVideo(mediaId: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const mid = z.uuid().parse(mediaId);
    const row = await currentRow();
    if (row?.video_media_id === mid) return { ok: false, error: "هذا هو الفيديو الحالي ولا يمكن تجاهله" };
    const supabase = await createSessionClient();
    const media = await getMedia(mid, supabase);
    if (!media || media.kind !== "video") return { ok: true };
    await deleteIfUnused(mid);
    revalidateAdmin();
    return { ok: true, message: "تم حذف الفيديو المرفوع غير المحفوظ" };
  } catch (err) {
    return actionError(err);
  }
}
