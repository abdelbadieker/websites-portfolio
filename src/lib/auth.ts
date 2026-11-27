import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";

export type AdminRole = "owner" | "admin" | "editor";

export interface AdminSession {
  userId: string;
  email: string;
  role: AdminRole;
}

/** The signed-in administrator, or null (memoised per request). */
export const getAdmin = cache(async (): Promise<AdminSession | null> => {
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("admin_users").select("role").eq("user_id", user.id).maybeSingle();
  if (!data) return null;
  return { userId: user.id, email: user.email ?? "", role: data.role as AdminRole };
});

/** For pages/layouts: redirect to the login page when not an administrator. */
export async function requireAdminPage(roles?: AdminRole[]): Promise<AdminSession> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login?error=unauthorized");
  if (roles && !roles.includes(admin.role)) redirect("/admin?error=forbidden");
  return admin;
}

export class AuthError extends Error {
  constructor(message = "غير مصرّح لك بهذا الإجراء") {
    super(message);
    this.name = "AuthError";
  }
}

/** For server actions / route handlers: throw when not authorised. */
export async function requireAdmin(roles?: AdminRole[]): Promise<AdminSession> {
  const admin = await getAdmin();
  if (!admin) throw new AuthError();
  if (roles && !roles.includes(admin.role)) throw new AuthError("صلاحياتك لا تسمح بهذا الإجراء");
  return admin;
}

/** Standard result type for server actions used by admin forms. */
export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export function actionError(err: unknown): { ok: false; error: string } {
  if (err instanceof AuthError) return { ok: false, error: err.message };
  console.error(err);
  const msg = err instanceof Error ? err.message : String(err);
  return { ok: false, error: msg || "حدث خطأ غير متوقع" };
}
