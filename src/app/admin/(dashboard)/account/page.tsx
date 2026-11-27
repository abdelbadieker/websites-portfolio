import type { Metadata } from "next";
import { KeyRound, UserRound } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { Card, CardHeader, PageHeader } from "@/components/admin/ui";
import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";
import { ROLE_LABELS } from "@/components/admin/lib/labels";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "حسابي" };

export default async function AccountPage() {
  const admin = await requireAdminPage();
  return (
    <>
      <PageHeader title="حسابي" description="بيانات حسابك في لوحة التحكم." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader title="بيانات الحساب" icon={UserRound} />
          <dl className="divide-y divide-line text-sm">
            <div className="flex flex-wrap justify-between gap-2 px-5 py-3">
              <dt className="text-muted">البريد الإلكتروني</dt>
              <dd className="ltr font-medium">{admin.email}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 px-5 py-3">
              <dt className="text-muted">الدور</dt>
              <dd className="font-medium">{ROLE_LABELS[admin.role]}</dd>
            </div>
          </dl>
          <p className="border-t border-line px-5 py-3 text-[13px] leading-6 text-muted">
            تتم إضافة المسؤولين وتغيير أدوارهم من خلال مالك المشروع فقط (خارج لوحة التحكم).
          </p>
        </Card>
        <Card>
          <CardHeader title="تغيير كلمة المرور" description="استخدم كلمة مرور طويلة وفريدة لا تستعملها في مكان آخر." icon={KeyRound} />
          <div className="p-5">
            <ChangePasswordForm />
          </div>
        </Card>
      </div>
    </>
  );
}
