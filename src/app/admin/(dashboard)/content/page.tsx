import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth";
import { getConfigState } from "@/lib/data/admin";
import { Alert, PageHeader } from "@/components/admin/ui";
import { ContentEditor } from "@/components/admin/ContentEditor";
import { formatDateTime } from "@/components/admin/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "محتوى الموقع" };

export default async function ContentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage();
  const sp = await searchParams;
  const state = await getConfigState("content");
  const section = typeof sp.section === "string" ? sp.section : undefined;

  return (
    <>
      <PageHeader
        title="محتوى الموقع"
        description="عدّل نصوص كل قسم في الصفحة الرئيسية. التعديلات تُحفظ كمسودة، ولا تظهر للزوار إلا بعد «نشر التغييرات»."
      />
      {!state.exists ? (
        <Alert tone="info" className="mb-4">
          لم يُحفظ أي محتوى بعد؛ يعرض الموقع حالياً النصوص الافتراضية، وهي نقطة البداية هنا.
        </Alert>
      ) : (
        <p className="mb-4 text-[12.5px] text-muted">
          آخر حفظ: {formatDateTime(state.updatedAt)} · آخر نشر: {formatDateTime(state.publishedAt)}
        </p>
      )}
      <ContentEditor draft={state.draft} published={state.published} initialSection={section} />
    </>
  );
}
