"use server";

import { z } from "zod";
import { requireAdmin, actionError, type ActionResult } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { revalidateSite } from "@/lib/revalidate";
import { PROJECT_CATEGORIES } from "@/lib/types";
import { SLUG_RE, isLatinText, slugify } from "@/components/admin/lib/slug";
import { invalid, isHttpUrl, revalidateAdmin } from "./helpers";

const id = z.uuid("معرّف غير صالح");

const projectSchema = z.object({
  id: id.nullable().optional(),
  title: z.string().trim().min(1, "عنوان المشروع مطلوب").max(160, "العنوان طويل جداً (160 حرفاً كحد أقصى)"),
  slug: z.string().trim().toLowerCase().max(80, "المعرّف طويل جداً"),
  category: z.enum(PROJECT_CATEGORIES, "اختر تصنيفاً صحيحاً"),
  summary: z.string().trim().max(400, "الوصف المختصر طويل جداً (400 حرف كحد أقصى)"),
  description: z.string().trim().max(8000, "الوصف طويل جداً"),
  features: z
    .array(
      z.object({
        title: z.string().trim().max(160, "عنوان الميزة طويل جداً"),
        description: z.string().trim().max(1000, "وصف الميزة طويل جداً"),
      }),
    )
    .max(40, "عدد الميزات كبير جداً"),
  technologies: z.array(z.string().trim().min(1).max(60)).max(40, "عدد التقنيات كبير جداً"),
  live_url: z.string().trim().max(500),
  cover_media_id: id.nullable(),
  images: z
    .array(
      z.object({
        media_id: id,
        caption: z.string().trim().max(300, "التعليق طويل جداً"),
        device: z.enum(["desktop", "mobile", "other"]),
      }),
    )
    .max(60, "عدد الصور كبير جداً (60 كحد أقصى)"),
});

export type ProjectInput = z.input<typeof projectSchema>;

/** Create or update a project, its features and its ordered screenshots. */
export async function saveProject(input: ProjectInput): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
    const parsed = projectSchema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);
    const v = parsed.data;
    const fieldErrors: Record<string, string> = {};

    let slug = v.slug;
    if (!slug) {
      if (isLatinText(v.title)) slug = slugify(v.title);
      else fieldErrors.slug = "العنوان بالعربية؛ أدخل معرّفاً للرابط بأحرف إنجليزية (مثال: coffee-shop)";
    }
    if (slug && !SLUG_RE.test(slug)) {
      fieldErrors.slug = "استخدم أحرفاً إنجليزية صغيرة وأرقاماً وشرطات فقط (مثال: my-project-1)";
    }
    const liveUrl = v.live_url || null;
    if (liveUrl && !isHttpUrl(liveUrl)) fieldErrors.live_url = "يجب أن يبدأ الرابط بـ http:// أو https://";

    const supabase = await createSessionClient();

    if (slug && !fieldErrors.slug) {
      let q = supabase.from("projects").select("id").eq("slug", slug).limit(1);
      if (v.id) q = q.neq("id", v.id);
      const { data: clash, error } = await q;
      if (error) throw error;
      if (clash && clash.length > 0) fieldErrors.slug = "هذا المعرّف مستخدم في مشروع آخر";
    }

    // De-duplicate images and verify every referenced file exists and is an image.
    const seen = new Set<string>();
    const images = v.images.filter((img) => (seen.has(img.media_id) ? false : (seen.add(img.media_id), true)));
    const mediaIds = [...new Set([...images.map((i) => i.media_id), ...(v.cover_media_id ? [v.cover_media_id] : [])])];
    if (mediaIds.length > 0) {
      const { data: found, error } = await supabase.from("media").select("id, kind").in("id", mediaIds);
      if (error) throw error;
      const ok = new Set((found ?? []).filter((m) => m.kind === "image").map((m) => m.id as string));
      if (mediaIds.some((m) => !ok.has(m))) fieldErrors.images = "بعض الصور المختارة غير موجودة في المكتبة أو ليست صوراً";
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, error: "يرجى تصحيح الحقول المحددة", fieldErrors };
    }

    const features = v.features.filter((f) => f.title || f.description);
    const technologies = [...new Set(v.technologies.map((t) => t.trim()).filter(Boolean))];
    const row = {
      title: v.title,
      slug,
      category: v.category,
      summary: v.summary || null,
      description: v.description || null,
      features,
      technologies,
      live_url: liveUrl,
      cover_media_id: v.cover_media_id,
    };

    let projectId = v.id ?? null;
    let isPublished = false;
    if (projectId) {
      const { data, error } = await supabase.from("projects").update(row).eq("id", projectId).select("id, status").maybeSingle();
      if (error) throw error;
      if (!data) return { ok: false, error: "المشروع غير موجود أو تم حذفه" };
      isPublished = data.status === "published";
    } else {
      const { data: last, error: lastErr } = await supabase
        .from("projects")
        .select("sort_order")
        .order("sort_order", { ascending: false })
        .limit(1);
      if (lastErr) throw lastErr;
      const sortOrder = (last?.[0]?.sort_order ?? -1) + 1;
      const { data, error } = await supabase
        .from("projects")
        .insert({ ...row, status: "draft", sort_order: sortOrder })
        .select("id")
        .single();
      if (error) throw error;
      projectId = data.id as string;
    }

    // Sync screenshots: upsert the new ordered list, then drop removed rows.
    if (images.length > 0) {
      const { error } = await supabase.from("project_images").upsert(
        images.map((img, index) => ({
          project_id: projectId,
          media_id: img.media_id,
          caption: img.caption || null,
          device: img.device,
          sort_order: index,
        })),
        { onConflict: "project_id,media_id" },
      );
      if (error) throw error;
    }
    let del = supabase.from("project_images").delete().eq("project_id", projectId);
    if (images.length > 0) del = del.not("media_id", "in", `(${images.map((i) => i.media_id).join(",")})`);
    const { error: delErr } = await del;
    if (delErr) throw delErr;

    revalidateAdmin();
    if (isPublished) revalidateSite();
    return { ok: true, data: { id: projectId }, message: v.id ? "تم حفظ المشروع" : "تم إنشاء المشروع كمسودة" };
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && (err as { code?: string }).code === "23505") {
      return { ok: false, error: "هذا المعرّف مستخدم في مشروع آخر", fieldErrors: { slug: "هذا المعرّف مستخدم في مشروع آخر" } };
    }
    return actionError(err);
  }
}

/** Delete a project and its screenshot links. The media files stay in the library. */
export async function deleteProject(projectId: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const pid = id.parse(projectId);
    const supabase = await createSessionClient();
    const { data: existing, error: readErr } = await supabase.from("projects").select("id, status").eq("id", pid).maybeSingle();
    if (readErr) throw readErr;
    if (!existing) return { ok: false, error: "المشروع غير موجود أو تم حذفه مسبقاً" };
    const { error: imgErr } = await supabase.from("project_images").delete().eq("project_id", pid);
    if (imgErr) throw imgErr;
    const { error } = await supabase.from("projects").delete().eq("id", pid);
    if (error) throw error;
    revalidateAdmin();
    if (existing.status === "published") revalidateSite();
    return { ok: true, message: "تم حذف المشروع (بقيت صوره في مكتبة الوسائط)" };
  } catch (err) {
    return actionError(err);
  }
}

export async function setProjectStatus(projectId: string, status: "draft" | "published"): Promise<ActionResult> {
  try {
    await requireAdmin();
    const pid = id.parse(projectId);
    const next = z.enum(["draft", "published"]).parse(status);
    const supabase = await createSessionClient();
    const { data, error } = await supabase
      .from("projects")
      .update({ status: next, published_at: next === "published" ? new Date().toISOString() : null })
      .eq("id", pid)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data) return { ok: false, error: "المشروع غير موجود" };
    revalidateAdmin();
    revalidateSite();
    return { ok: true, message: next === "published" ? "تم نشر المشروع" : "تم إلغاء نشر المشروع" };
  } catch (err) {
    return actionError(err);
  }
}

/** Move a project one step up/down. Orders are normalised to 0..n-1 on every move. */
export async function moveProject(projectId: string, direction: "up" | "down"): Promise<ActionResult> {
  try {
    await requireAdmin();
    const pid = id.parse(projectId);
    const dir = z.enum(["up", "down"]).parse(direction);
    const supabase = await createSessionClient();
    const { data, error } = await supabase
      .from("projects")
      .select("id, status, sort_order")
      .order("sort_order")
      .order("created_at");
    if (error) throw error;
    const list = (data ?? []) as { id: string; status: string; sort_order: number }[];
    const index = list.findIndex((p) => p.id === pid);
    if (index === -1) return { ok: false, error: "المشروع غير موجود" };
    const target = dir === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= list.length) return { ok: true };
    const reordered = [...list];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    const changed = reordered.map((p, i) => ({ ...p, next: i })).filter((p) => p.sort_order !== p.next);
    const results = await Promise.all(
      changed.map((p) => supabase.from("projects").update({ sort_order: p.next }).eq("id", p.id)),
    );
    for (const r of results) if (r.error) throw r.error;
    revalidateAdmin();
    if (changed.some((p) => p.status === "published")) revalidateSite();
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}
