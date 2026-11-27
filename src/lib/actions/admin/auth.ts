"use server";

import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireAdmin, actionError, type ActionResult } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

export interface LoginState {
  error?: string;
  email?: string;
}

const GENERIC_LOGIN_ERROR = "البريد الإلكتروني أو كلمة المرور غير صحيحة، أو أن الحساب لا يملك صلاحية الدخول.";

const loginSchema = z.object({
  email: z.email().max(200),
  password: z.string().min(1).max(200),
  next: z.string().max(300).optional(),
});

/** Only same-site admin paths are allowed as a post-login destination. */
function safeNext(raw: string | undefined | null): string {
  if (!raw) return "/admin";
  if (!raw.startsWith("/admin")) return "/admin";
  if (raw.startsWith("//") || raw.includes("\\") || /\s/.test(raw)) return "/admin";
  if ([...raw].some((ch) => ch.charCodeAt(0) < 32)) return "/admin";
  if (raw === "/admin/login" || raw.startsWith("/admin/login?") || raw.startsWith("/admin/login/")) return "/admin";
  if (!/^\/admin(\/|\?|#|$)/.test(raw)) return "/admin";
  return raw;
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
    next: String(formData.get("next") ?? "") || undefined,
  });
  const email = String(formData.get("email") ?? "").trim();
  if (!parsed.success) return { error: GENERIC_LOGIN_ERROR, email };

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error || !data.session || !data.user) return { error: GENERIC_LOGIN_ERROR, email };

  // Verify the account is a dashboard administrator (RLS: admins can read admin_users).
  const verifier = createClient(supabaseUrl(), supabasePublishableKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${data.session.access_token}` } },
  });
  const { data: adminRow, error: adminError } = await verifier
    .from("admin_users")
    .select("role")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (adminError || !adminRow) {
    await supabase.auth.signOut();
    return { error: GENERIC_LOGIN_ERROR, email };
  }

  redirect(safeNext(parsed.data.next));
}

export async function logoutAction(): Promise<void> {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

const passwordSchema = z
  .object({
    current: z.string().min(1, "أدخل كلمة المرور الحالية").max(200),
    password: z.string().min(10, "يجب أن تتكون كلمة المرور من 10 أحرف على الأقل").max(200),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "كلمتا المرور غير متطابقتين" })
  .refine((v) => v.password !== v.current, { path: ["password"], message: "اختر كلمة مرور مختلفة عن الحالية" });

export async function changePasswordAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const parsed = passwordSchema.safeParse({
      current: String(formData.get("current") ?? ""),
      password: String(formData.get("password") ?? ""),
      confirm: String(formData.get("confirm") ?? ""),
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const i of parsed.error.issues) fieldErrors[String(i.path[0] ?? "_")] ??= i.message;
      return { ok: false, error: "يرجى مراجعة الحقول", fieldErrors };
    }
    const supabase = await createSessionClient();
    // Re-authenticate with the current password before changing it.
    const check = await supabase.auth.signInWithPassword({ email: admin.email, password: parsed.data.current });
    if (check.error) return { ok: false, error: "كلمة المرور الحالية غير صحيحة", fieldErrors: { current: "كلمة المرور الحالية غير صحيحة" } };
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) return { ok: false, error: "تعذر تغيير كلمة المرور. جرّب كلمة مرور أقوى أو أعد المحاولة لاحقاً." };
    return { ok: true, message: "تم تغيير كلمة المرور بنجاح" };
  } catch (err) {
    return actionError(err);
  }
}
