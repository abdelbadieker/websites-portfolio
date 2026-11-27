import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth";
import { getConfigState } from "@/lib/data/admin";
import { Alert, PageHeader } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { formatDateTime } from "@/components/admin/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "الإعدادات" };

export default async function SettingsPage() {
  const admin = await requireAdminPage();
  const state = await getConfigState("settings");
  const readOnly = admin.role === "editor";

  return (
    <>
      <PageHeader
        title="الإعدادات"
        description="اسم العلامة والشعار وأرقام التواصل والألوان. التعديلات تُحفظ كمسودة ولا تظهر للزوار إلا بعد النشر."
      />
      {!state.exists ? (
        <Alert tone="info" className="mb-4">
          لم تُحفظ أي إعدادات بعد؛ يستخدم الموقع حالياً القيم الافتراضية.
        </Alert>
      ) : (
        <p className="mb-4 text-[12.5px] text-muted">
          آخر حفظ: {formatDateTime(state.updatedAt)} · آخر نشر: {formatDateTime(state.publishedAt)}
        </p>
      )}
      <SettingsForm draft={state.draft} published={state.published} readOnly={readOnly} />
    </>
  );
}
