"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin, actionError, type ActionResult } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { LEAD_STATUSES, LEAD_STATUS_LABELS, type LeadStatus } from "@/lib/types";
import { revalidateAdmin } from "./helpers";

const id = z.uuid("معرّف غير صالح");

export async function updateLeadStatus(leadId: string, status: LeadStatus): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const lid = id.parse(leadId);
    const next = z.enum(LEAD_STATUSES).parse(status);
    const supabase = await createSessionClient();
    const { data: lead, error: readErr } = await supabase.from("leads").select("id, status").eq("id", lid).maybeSingle();
    if (readErr) throw readErr;
    if (!lead) return { ok: false, error: "العميل غير موجود" };
    if (lead.status === next) return { ok: true, message: "الحالة لم تتغير" };
    const { error } = await supabase.from("leads").update({ status: next }).eq("id", lid);
    if (error) throw error;
    const { error: actErr } = await supabase.from("lead_activity").insert({
      lead_id: lid,
      type: "status",
      from_status: lead.status,
      to_status: next,
      created_by: admin.userId,
    });
    if (actErr) throw actErr;
    revalidateAdmin();
    return { ok: true, message: `تم تغيير الحالة إلى «${LEAD_STATUS_LABELS[next]}»` };
  } catch (err) {
    return actionError(err);
  }
}

const noteSchema = z.string().trim().min(1, "اكتب الملاحظة أولاً").max(4000, "الملاحظة طويلة جداً");

export async function addLeadNote(leadId: string, body: string): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const lid = id.parse(leadId);
    const parsed = noteSchema.safeParse(body);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "ملاحظة غير صالحة" };
    const supabase = await createSessionClient();
    const { data: lead, error: readErr } = await supabase.from("leads").select("id").eq("id", lid).maybeSingle();
    if (readErr) throw readErr;
    if (!lead) return { ok: false, error: "العميل غير موجود" };
    const { error } = await supabase
      .from("lead_activity")
      .insert({ lead_id: lid, type: "note", body: parsed.data, created_by: admin.userId });
    if (error) throw error;
    revalidateAdmin();
    return { ok: true, message: "تمت إضافة الملاحظة" };
  } catch (err) {
    return actionError(err);
  }
}

export async function updateLeadNotes(leadId: string, notes: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const lid = id.parse(leadId);
    const parsed = z.string().trim().max(8000, "النص طويل جداً").safeParse(notes);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "نص غير صالح" };
    const supabase = await createSessionClient();
    const { data, error } = await supabase
      .from("leads")
      .update({ notes: parsed.data || null })
      .eq("id", lid)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data) return { ok: false, error: "العميل غير موجود" };
    revalidateAdmin();
    return { ok: true, message: "تم حفظ الملاحظات" };
  } catch (err) {
    return actionError(err);
  }
}

/** Owner/admin only (also enforced by RLS). Redirects back to the inbox. */
export async function deleteLead(leadId: string): Promise<ActionResult> {
  try {
    await requireAdmin(["owner", "admin"]);
    const lid = id.parse(leadId);
    const supabase = await createSessionClient();
    const { data, error } = await supabase.from("leads").delete().eq("id", lid).select("id");
    if (error) throw error;
    if (!data || data.length === 0) return { ok: false, error: "تعذر حذف العميل (غير موجود أو لا تملك الصلاحية)" };
    revalidateAdmin();
  } catch (err) {
    return actionError(err);
  }
  redirect("/admin/leads?deleted=1");
}
