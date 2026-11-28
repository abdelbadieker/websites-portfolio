"use server";

import { z } from "zod";
import { requireAdmin, actionError, type ActionResult, type AdminRole } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { defaultContent } from "@/lib/content/defaults";
import { conform } from "@/lib/content/merge";
import { conformSettings } from "@/lib/content/settings";
import type { SiteContent, SiteSettings } from "@/lib/content/types";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp";
import { revalidateSite } from "@/lib/revalidate";
import { getConfigState } from "@/lib/data/admin";
import { isHttpUrl, revalidateAdmin } from "./helpers";

const keySchema = z.enum(["content", "settings"]);
type Key = z.infer<typeof keySchema>;

const SETTINGS_ROLES: AdminRole[] = ["owner", "admin"];
const rolesFor = (key: Key) => (key === "settings" ? SETTINGS_ROLES : undefined);

const HEX = /^#[0-9a-fA-F]{6}$/;

async function writeDraft(key: Key, draft: unknown, userId: string) {
  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("site_config")
    .upsert({ key, draft, updated_at: new Date().toISOString(), updated_by: userId }, { onConflict: "key" });
  if (error) throw error;
}

async function dirtyAfterSave(key: Key) {
  const state = key === "content" ? await getConfigState("content") : await getConfigState("settings");
  return state.dirty;
}

/** Save the website copy draft. Input is sanitised to exactly the defaults' shape. */
export async function saveContentDraft(input: unknown): Promise<ActionResult<{ content: SiteContent; dirty: boolean }>> {
  try {
    const admin = await requireAdmin();
    const content = conform<SiteContent>(defaultContent, input);
    await writeDraft("content", content, admin.userId);
    revalidateAdmin();
    return { ok: true, data: { content, dirty: await dirtyAfterSave("content") }, message: "تم حفظ المسودة" };
  } catch (err) {
    return actionError(err);
  }
}

function validateSettings(raw: unknown): { settings: SiteSettings; fieldErrors: Record<string, string> } {
  const s = conformSettings(raw);
  const errors: Record<string, string> = {};

  if (!s.brandName) errors.brandName = "اسم العلامة مطلوب";
  if (s.brandName.length > 80) errors.brandName = "اسم العلامة طويل جداً";

  // WhatsApp lines: drop empty rows, normalise numbers, reject duplicates.
  const contacts: SiteSettings["whatsappContacts"] = [];
  const seenNumbers = new Set<string>();
  s.whatsappContacts.forEach((c, i) => {
    const label = c.label.trim();
    const raw = c.number.trim();
    if (!raw && !label) return;
    // Error keys use the row index as shown in the admin form.
    if (label.length > 40) errors[`whatsappContacts.${i}.label`] = "الاسم طويل جداً (40 حرفاً كحد أقصى)";
    const n = normalizeWhatsAppNumber(raw);
    if (!n) errors[`whatsappContacts.${i}.number`] = "رقم واتساب غير صالح. اكتبه بالصيغة الدولية مثل 213555123456 أو 0555123456";
    else if (seenNumbers.has(n)) errors[`whatsappContacts.${i}.number`] = "هذا الرقم مكرر";
    else seenNumbers.add(n);
    contacts.push({ label, number: n || raw });
  });
  if (contacts.length > 10) errors.whatsappContacts = "الحد الأقصى 10 أرقام";
  s.whatsappContacts = contacts;

  if (s.email && !z.email().safeParse(s.email).success) errors.email = "البريد الإلكتروني غير صحيح";
  if (s.phone.length > 30) errors.phone = "رقم الهاتف طويل جداً";

  for (const [k, v] of Object.entries(s.socials) as [keyof SiteSettings["socials"], string][]) {
    if (v && !isHttpUrl(v)) errors[`socials.${k}`] = "يجب أن يبدأ الرابط بـ https://";
  }
  if (s.portfolioUrl && !isHttpUrl(s.portfolioUrl)) errors.portfolioUrl = "يجب أن يبدأ الرابط بـ https://";
  if (s.logoUrl && !isHttpUrl(s.logoUrl)) errors.logoUrl = "رابط الشعار غير صالح";
  if (s.faviconUrl && !isHttpUrl(s.faviconUrl)) errors.faviconUrl = "رابط الأيقونة غير صالح";

  for (const k of ["primary", "ink", "paper"] as const) {
    if (!HEX.test(s.colors[k])) errors[`colors.${k}`] = "اكتب اللون بصيغة ‎#RRGGBB";
    else s.colors[k] = s.colors[k].toUpperCase();
  }
  return { settings: s, fieldErrors: errors };
}

/** Save the settings draft (owner/admin only) after server-side validation. */
export async function saveSettingsDraft(input: unknown): Promise<ActionResult<{ settings: SiteSettings; dirty: boolean }>> {
  try {
    const admin = await requireAdmin(SETTINGS_ROLES);
    const { settings, fieldErrors } = validateSettings(input);
    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, error: "يرجى تصحيح الحقول المحددة قبل الحفظ", fieldErrors };
    }
    await writeDraft("settings", settings, admin.userId);
    revalidateAdmin();
    return { ok: true, data: { settings, dirty: await dirtyAfterSave("settings") }, message: "تم حفظ المسودة" };
  } catch (err) {
    return actionError(err);
  }
}

/** Copy the saved draft to the published column and refresh the public site. */
export async function publishConfig(keyInput: Key): Promise<ActionResult> {
  try {
    const key = keySchema.parse(keyInput);
    const admin = await requireAdmin(rolesFor(key));
    const supabase = await createSessionClient();
    const { data, error } = await supabase.from("site_config").select("draft").eq("key", key).maybeSingle();
    if (error) throw error;
    const draft =
      key === "content"
        ? conform<SiteContent>(defaultContent, data?.draft ?? {})
        : validateSettings(data?.draft ?? {}).settings;
    const now = new Date().toISOString();
    const { error: upErr } = await supabase
      .from("site_config")
      .upsert({ key, draft, published: draft, published_at: now, updated_at: now, updated_by: admin.userId }, { onConflict: "key" });
    if (upErr) throw upErr;
    revalidateSite();
    revalidateAdmin();
    return { ok: true, message: key === "content" ? "تم نشر محتوى الموقع" : "تم نشر الإعدادات" };
  } catch (err) {
    return actionError(err);
  }
}

/** Throw away the draft: reset it to the currently published version. */
export async function discardConfigDraft(keyInput: Key): Promise<ActionResult<{ value: SiteContent | SiteSettings }>> {
  try {
    const key = keySchema.parse(keyInput);
    const admin = await requireAdmin(rolesFor(key));
    const supabase = await createSessionClient();
    const { data, error } = await supabase.from("site_config").select("published").eq("key", key).maybeSingle();
    if (error) throw error;
    const value =
      key === "content"
        ? conform<SiteContent>(defaultContent, data?.published ?? {})
        : conformSettings(data?.published ?? {});
    if (data) await writeDraft(key, data.published ?? {}, admin.userId);
    revalidateAdmin();
    return { ok: true, data: { value }, message: "تم تجاهل التغييرات والعودة إلى النسخة المنشورة" };
  } catch (err) {
    return actionError(err);
  }
}
