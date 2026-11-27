import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftRight, ArrowRight, MessageCircle, Phone, StickyNote } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { getLead } from "@/lib/data/admin";
import { BUSINESS_CATEGORY_OPTIONS, SERVICE_OPTIONS, labelFor } from "@/lib/leads";
import { LEAD_STATUS_LABELS, type LeadStatus } from "@/lib/types";
import { Badge, Card, CardHeader, PageHeader, buttonClass } from "@/components/admin/ui";
import { DeleteLeadButton, LeadNoteForm, LeadNotesField, LeadStatusForm } from "@/components/admin/LeadActions";
import { LEAD_STATUS_TONES } from "@/components/admin/lib/labels";
import { leadWhatsAppUrl, telHref } from "@/components/admin/lib/leads";
import { formatDateTime } from "@/components/admin/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "تفاصيل العميل" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const statusLabel = (s: string | null) => (s && s in LEAD_STATUS_LABELS ? LEAD_STATUS_LABELS[s as LeadStatus] : (s ?? "—"));

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminPage();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const data = await getLead(id);
  if (!data) notFound();
  const { lead, activity } = data;
  const wa = leadWhatsAppUrl(lead.phone, lead.name);
  const canDelete = admin.role === "owner" || admin.role === "admin";

  const rows: [string, React.ReactNode][] = [
    ["الاسم", lead.name],
    ["اسم النشاط", lead.business_name || "—"],
    [
      "الهاتف",
      <a key="p" href={telHref(lead.phone)} className="ltr hover:underline">
        {lead.phone}
      </a>,
    ],
    [
      "البريد الإلكتروني",
      lead.email ? (
        <a key="e" href={`mailto:${lead.email}`} className="ltr hover:underline">
          {lead.email}
        </a>
      ) : (
        "—"
      ),
    ],
    ["نوع النشاط", labelFor(BUSINESS_CATEGORY_OPTIONS, lead.business_category)],
    ["الخدمة المطلوبة", labelFor(SERVICE_OPTIONS, lead.requested_service)],
    ["تاريخ الطلب", formatDateTime(lead.created_at)],
    ["آخر تحديث", formatDateTime(lead.updated_at)],
  ];
  const tracking: [string, string | null][] = [
    ["المصدر", lead.source],
    ["المرجع (ref)", lead.ref],
    ["utm_source", lead.utm_source],
    ["utm_medium", lead.utm_medium],
    ["utm_campaign", lead.utm_campaign],
    ["معرّف خارجي", lead.external_id],
  ];

  return (
    <>
      <Link href="/admin/leads" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
        <ArrowRight className="size-4" aria-hidden />
        العملاء المحتملون
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {lead.name}
            <Badge tone={LEAD_STATUS_TONES[lead.status]}>{LEAD_STATUS_LABELS[lead.status]}</Badge>
          </span>
        }
        description={lead.business_name ?? undefined}
        actions={
          <>
            <a href={telHref(lead.phone)} className={buttonClass("secondary")}>
              <Phone className="size-4" aria-hidden />
              اتصال
            </a>
            {wa ? (
              <a href={wa} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>
                <MessageCircle className="size-4" aria-hidden />
                واتساب
              </a>
            ) : null}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="بيانات الطلب" />
            <dl className="divide-y divide-line text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8rem_1fr] gap-3 px-5 py-2.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="min-w-0 break-words font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-line px-5 py-4">
              <p className="mb-1.5 text-[13px] text-muted">رسالة العميل</p>
              <p className="whitespace-pre-line text-sm leading-7">{lead.message || "—"}</p>
            </div>
          </Card>

          <Card>
            <CardHeader title="مصدر الطلب" description="من أين جاء هذا العميل (للتتبع والحملات)." />
            <dl className="grid gap-x-6 gap-y-2 p-5 text-sm sm:grid-cols-2">
              {tracking.map(([k, v]) => (
                <div key={k} className="flex flex-wrap justify-between gap-2">
                  <dt className="text-muted">{k}</dt>
                  <dd className="ltr break-all font-medium">{v || "—"}</dd>
                </div>
              ))}
            </dl>
          </Card>

          {canDelete ? (
            <Card className="border-red-200">
              <CardHeader title="حذف العميل" description="يحذف الطلب وكل ملاحظاته نهائياً." actions={<DeleteLeadButton id={lead.id} name={lead.name} />} />
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="الحالة" description="يُسجَّل كل تغيير في سجل المتابعة." />
            <div className="p-5">
              <LeadStatusForm key={lead.status} id={lead.id} status={lead.status} />
            </div>
          </Card>
          <Card>
            <CardHeader title="ملاحظات عامة" />
            <div className="p-5">
              <LeadNotesField id={lead.id} notes={lead.notes ?? ""} />
            </div>
          </Card>
          <Card>
            <CardHeader title="سجل المتابعة" />
            <div className="space-y-5 p-5">
              <LeadNoteForm id={lead.id} />
              {activity.length === 0 ? (
                <p className="text-sm text-muted">لا توجد ملاحظات أو تغييرات بعد.</p>
              ) : (
                <ol className="relative space-y-4 border-s border-line ps-5">
                  {activity.map((a) => (
                    <li key={a.id} className="relative">
                      <span className="absolute -start-[1.72rem] top-0.5 grid size-5 place-items-center rounded-full border border-line bg-white text-muted">
                        {a.type === "status" ? <ArrowLeftRight className="size-3" aria-hidden /> : <StickyNote className="size-3" aria-hidden />}
                      </span>
                      <p className="text-[12px] text-muted">
                        {formatDateTime(a.created_at)} · {a.created_by === admin.userId ? "أنت" : "مسؤول"}
                      </p>
                      {a.type === "status" ? (
                        <p className="mt-0.5 text-sm">
                          غيّر الحالة من <strong>{statusLabel(a.from_status)}</strong> إلى <strong>{statusLabel(a.to_status)}</strong>
                        </p>
                      ) : (
                        <p className="mt-0.5 whitespace-pre-line text-sm leading-7">{a.body}</p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
