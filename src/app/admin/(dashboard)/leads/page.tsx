import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, Inbox, MessageCircle, Phone, Search } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { listLeads, parseLeadFilters } from "@/lib/data/admin";
import { BUSINESS_CATEGORY_OPTIONS, SERVICE_OPTIONS, labelFor } from "@/lib/leads";
import { LEAD_STATUSES, LEAD_STATUS_LABELS, type LeadStatus } from "@/lib/types";
import { Alert, Badge, Card, EmptyState, PageHeader, buttonClass, inputClass } from "@/components/admin/ui";
import { LEAD_STATUS_TONES } from "@/components/admin/lib/labels";
import { leadWhatsAppUrl, telHref } from "@/components/admin/lib/leads";
import { cn, formatDateTime } from "@/components/admin/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "العملاء المحتملون" };

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage();
  const sp = await searchParams;
  const filters = parseLeadFilters(sp);
  const q = (filters.q ?? "").slice(0, 80);
  const data = await listLeads(filters);
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));

  const qs = (over: { status?: LeadStatus | null; page?: number; q?: string }) => {
    const s = new URLSearchParams();
    const status = over.status !== undefined ? over.status : filters.status;
    const query = over.q !== undefined ? over.q : q;
    if (status) s.set("status", status);
    if (query) s.set("q", query);
    if (over.page && over.page > 1) s.set("page", String(over.page));
    const str = s.toString();
    return str ? `?${str}` : "";
  };

  const exportHref = `/admin/leads/export${qs({ page: 1 })}`;

  return (
    <>
      <PageHeader
        title="العملاء المحتملون"
        description="الطلبات الواردة من نموذج التواصل والقنوات المرتبطة. هذه البيانات خاصة ولا تظهر خارج لوحة التحكم."
        actions={
          <a href={exportHref} className={buttonClass("secondary")}>
            <Download className="size-4" aria-hidden />
            تصدير CSV
          </a>
        }
      />
      {sp.deleted === "1" ? (
        <Alert tone="success" className="mb-4">
          تم حذف العميل.
        </Alert>
      ) : null}

      <nav className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="تصفية حسب الحالة">
        <Link
          href={`/admin/leads${qs({ status: null, page: 1 })}`}
          className={cn(
            "inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[13px]",
            !filters.status ? "border-ink bg-ink text-paper" : "border-line bg-white hover:bg-paper-2",
          )}
        >
          الكل <span className="tabular-nums opacity-70">{data.allCount}</span>
        </Link>
        {LEAD_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/leads${qs({ status: s, page: 1 })}`}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[13px]",
              filters.status === s ? "border-ink bg-ink text-paper" : "border-line bg-white hover:bg-paper-2",
            )}
          >
            {LEAD_STATUS_LABELS[s]} <span className="tabular-nums opacity-70">{data.counts[s]}</span>
          </Link>
        ))}
      </nav>

      <Card>
        <form method="get" action="/admin/leads" className="flex flex-wrap items-center gap-2 border-b border-line p-4 sm:px-5">
          {filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
          <div className="relative min-w-48 flex-1">
            <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted" aria-hidden />
            <input name="q" defaultValue={q} placeholder="ابحث بالاسم أو النشاط أو الهاتف…" className={cn(inputClass, "ps-9")} aria-label="بحث" />
          </div>
          <button type="submit" className={buttonClass("dark")}>
            بحث
          </button>
          {q ? (
            <Link href={`/admin/leads${qs({ q: "", page: 1 })}`} className={buttonClass("ghost")}>
              مسح البحث
            </Link>
          ) : null}
        </form>

        {data.items.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={filters.status || q ? "لا توجد نتائج مطابقة" : "لا توجد طلبات بعد"}
            description={filters.status || q ? "جرّب تغيير الحالة أو كلمة البحث." : "ستظهر هنا الطلبات التي يرسلها الزوار عبر نموذج التواصل."}
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-paper text-[12.5px] text-muted">
                  <tr className="text-start">
                    <th className="px-4 py-2.5 text-start font-medium">العميل</th>
                    <th className="px-4 py-2.5 text-start font-medium">الهاتف</th>
                    <th className="px-4 py-2.5 text-start font-medium">النشاط / الخدمة</th>
                    <th className="px-4 py-2.5 text-start font-medium">الحالة</th>
                    <th className="px-4 py-2.5 text-start font-medium">التاريخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.items.map((l) => {
                    const wa = leadWhatsAppUrl(l.phone, l.name);
                    return (
                      <tr key={l.id} className="hover:bg-paper/60">
                        <td className="px-4 py-3">
                          <Link href={`/admin/leads/${l.id}`} className="font-medium text-ink hover:underline">
                            {l.name}
                          </Link>
                          {l.business_name ? <p className="text-[12.5px] text-muted">{l.business_name}</p> : null}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <a href={telHref(l.phone)} className="ltr whitespace-nowrap hover:underline">
                              {l.phone}
                            </a>
                            {wa ? (
                              <a href={wa} target="_blank" rel="noopener noreferrer" className="text-emerald-700 hover:text-emerald-800" aria-label={`واتساب ${l.name}`} title="واتساب">
                                <MessageCircle className="size-4" />
                              </a>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[13px]">
                          <p>{labelFor(BUSINESS_CATEGORY_OPTIONS, l.business_category)}</p>
                          <p className="text-muted">{labelFor(SERVICE_OPTIONS, l.requested_service)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={LEAD_STATUS_TONES[l.status]}>{LEAD_STATUS_LABELS[l.status]}</Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-[12.5px] text-muted">{formatDateTime(l.created_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-line md:hidden">
              {data.items.map((l) => {
                const wa = leadWhatsAppUrl(l.phone, l.name);
                return (
                  <li key={l.id} className="space-y-2 px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/admin/leads/${l.id}`} className="min-w-0">
                        <p className="truncate font-medium">{l.name}</p>
                        {l.business_name ? <p className="truncate text-[12.5px] text-muted">{l.business_name}</p> : null}
                      </Link>
                      <Badge tone={LEAD_STATUS_TONES[l.status]}>{LEAD_STATUS_LABELS[l.status]}</Badge>
                    </div>
                    <p className="text-[12.5px] text-muted">
                      {labelFor(SERVICE_OPTIONS, l.requested_service)} · {formatDateTime(l.created_at)}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <a href={telHref(l.phone)} className={buttonClass("secondary", "sm")}>
                        <Phone className="size-4" aria-hidden />
                        <span className="ltr">{l.phone}</span>
                      </a>
                      {wa ? (
                        <a href={wa} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm", "text-emerald-700")}>
                          <MessageCircle className="size-4" aria-hidden />
                          واتساب
                        </a>
                      ) : null}
                      <Link href={`/admin/leads/${l.id}`} className={buttonClass("ghost", "sm")}>
                        التفاصيل
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>

            {pages > 1 ? (
              <nav className="flex items-center justify-between gap-2 border-t border-line px-4 py-3 sm:px-5" aria-label="الصفحات">
                {data.page > 1 ? (
                  <Link href={`/admin/leads${qs({ page: data.page - 1 })}`} className={buttonClass("secondary", "sm")}>
                    <ChevronRight className="size-4" aria-hidden />
                    السابق
                  </Link>
                ) : (
                  <span />
                )}
                <span className="text-[13px] text-muted">
                  صفحة {data.page} من {pages} · {data.total} طلب
                </span>
                {data.page < pages ? (
                  <Link href={`/admin/leads${qs({ page: data.page + 1 })}`} className={buttonClass("secondary", "sm")}>
                    التالي
                    <ChevronLeft className="size-4" aria-hidden />
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            ) : null}
          </>
        )}
      </Card>
    </>
  );
}
