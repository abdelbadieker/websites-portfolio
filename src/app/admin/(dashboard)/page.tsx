import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Clapperboard, FolderKanban, Images, Inbox, Plus } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { getOverview } from "@/lib/data/admin";
import { formatBytes } from "@/lib/media";
import { SERVICE_OPTIONS, labelFor } from "@/lib/leads";
import { LEAD_STATUS_LABELS } from "@/lib/types";
import { Alert, Badge, Card, CardHeader, EmptyState, PageHeader, StatCard, buttonClass } from "@/components/admin/ui";
import { LEAD_STATUS_TONES, ROLE_LABELS } from "@/components/admin/lib/labels";
import { formatDateTime, formatNumber } from "@/components/admin/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "نظرة عامة" };

const VIDEO_LABELS = {
  none: { text: "لا يوجد فيديو", tone: "neutral" as const },
  unpublished: { text: "مرفوع وغير منشور", tone: "warning" as const },
  published: { text: "منشور", tone: "success" as const },
};

export default async function OverviewPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await requireAdminPage();
  const sp = await searchParams;
  const data = await getOverview();
  const video = VIDEO_LABELS[data.video];

  return (
    <>
      <PageHeader
        title="نظرة عامة"
        description="ملخص سريع لحالة موقعك: المشاريع والوسائط والفيديو والطلبات الواردة."
        actions={
          <Link href="/admin/projects/new" className={buttonClass("primary")}>
            <Plus className="size-4" aria-hidden />
            مشروع جديد
          </Link>
        }
      />

      <div className="space-y-3">
        {sp.error === "forbidden" ? (
          <Alert tone="error" title="لا تملك صلاحية الوصول إلى تلك الصفحة">
            صلاحيات حسابك ({ROLE_LABELS[admin.role]}) لا تسمح بهذا الإجراء. تواصل مع مالك الحساب إذا كنت تحتاج إليها.
          </Alert>
        ) : null}
        {data.whatsappMissing ? (
          <Alert
            tone="warning"
            title="لم يتم ضبط رقم واتساب بعد"
            actions={
              <Link href="/admin/settings#whatsapp" className={buttonClass("secondary", "sm")}>
                ضبط الرقم
              </Link>
            }
          >
            أزرار واتساب في الموقع لن تعمل حتى تضيف الرقم في الإعدادات وتنشرها.
          </Alert>
        ) : null}
        {data.contentDirty || data.settingsDirty ? (
          <Alert
            tone="info"
            title="توجد تغييرات غير منشورة"
            actions={
              <>
                {data.contentDirty ? (
                  <Link href="/admin/content" className={buttonClass("secondary", "sm")}>
                    المحتوى
                  </Link>
                ) : null}
                {data.settingsDirty ? (
                  <Link href="/admin/settings" className={buttonClass("secondary", "sm")}>
                    الإعدادات
                  </Link>
                ) : null}
                <Link href="/admin/preview" className={buttonClass("secondary", "sm")}>
                  معاينة
                </Link>
              </>
            }
          >
            {data.contentDirty && data.settingsDirty
              ? "مسودة المحتوى والإعدادات تختلف عن النسخة المنشورة."
              : data.contentDirty
                ? "مسودة محتوى الموقع تختلف عن النسخة المنشورة."
                : "مسودة الإعدادات تختلف عن النسخة المنشورة."}
          </Alert>
        ) : null}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="المشاريع"
          value={formatNumber(data.projects.total)}
          icon={FolderKanban}
          href="/admin/projects"
          hint={`${formatNumber(data.projects.published)} منشور · ${formatNumber(data.projects.drafts)} مسودة`}
        />
        <StatCard
          label="مكتبة الوسائط"
          value={formatNumber(data.media.count)}
          icon={Images}
          href="/admin/media"
          hint={<span className="ltr">{formatBytes(data.media.totalBytes)}</span>}
        />
        <StatCard
          label="الفيديو التعريفي"
          value={<Badge tone={video.tone} className="text-[13px]">{video.text}</Badge>}
          icon={Clapperboard}
          href="/admin/video"
        />
        <StatCard
          label="العملاء المحتملون"
          value={formatNumber(data.leads.total)}
          icon={Inbox}
          href="/admin/leads"
          hint={data.leads.new > 0 ? `${formatNumber(data.leads.new)} طلب جديد بانتظار الرد` : "لا توجد طلبات جديدة"}
        />
      </div>

      <Card className="mt-6">
        <CardHeader
          title="أحدث الطلبات"
          description="آخر 5 طلبات وصلت من نموذج التواصل."
          actions={
            <Link href="/admin/leads" className={buttonClass("ghost", "sm")}>
              كل الطلبات
              <ArrowLeft className="size-4" aria-hidden />
            </Link>
          }
        />
        {data.recentLeads.length === 0 ? (
          <EmptyState icon={Inbox} title="لا توجد طلبات بعد" description="ستظهر هنا الطلبات التي يرسلها الزوار عبر نموذج التواصل." />
        ) : (
          <ul className="divide-y divide-line">
            {data.recentLeads.map((lead) => (
              <li key={lead.id}>
                <Link href={`/admin/leads/${lead.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-paper sm:px-5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-ink">
                      {lead.name}
                      {lead.business_name ? <span className="text-muted"> · {lead.business_name}</span> : null}
                    </p>
                    <p className="truncate text-[13px] text-muted">{labelFor(SERVICE_OPTIONS, lead.requested_service)}</p>
                  </div>
                  <Badge tone={LEAD_STATUS_TONES[lead.status]}>{LEAD_STATUS_LABELS[lead.status]}</Badge>
                  <span className="text-[12.5px] text-muted">{formatDateTime(lead.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
