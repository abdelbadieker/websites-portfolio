import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { getAdmin } from "@/lib/auth";
import { LoginForm } from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
  robots: { index: false, follow: false },
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const rawNext = first(sp.next);
  // Same-site admin paths only (the login action re-validates this server-side).
  const next =
    /^\/admin(\/|\?|#|$)/.test(rawNext) && !rawNext.startsWith("/admin/login") && !/[\s\\]/.test(rawNext) ? rawNext : "/admin";

  // Already signed in as an administrator → go straight to the dashboard.
  const admin = await getAdmin().catch(() => null);
  if (admin) redirect(next);

  const notice = first(sp.error) === "unauthorized" ? "يرجى تسجيل الدخول بحساب مسؤول للمتابعة." : null;

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-ink text-paper">
            <LockKeyhole className="size-5" aria-hidden />
          </span>
          <h1 className="mt-4 text-xl font-semibold">لوحة التحكم</h1>
          <p className="mt-1 text-sm text-muted">سجّل الدخول لإدارة المشاريع والمحتوى والعملاء.</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <LoginForm next={next} notice={notice} />
        </div>
        <p className="mt-6 text-center text-xs leading-6 text-muted">
          هذه الصفحة مخصصة لفريق العمل فقط. لا يمكن إنشاء حساب من هنا.
        </p>
      </div>
    </main>
  );
}
