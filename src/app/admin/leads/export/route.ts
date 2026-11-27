import { NextResponse, type NextRequest } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { listLeadsForExport, parseLeadFilters } from "@/lib/data/admin";
import { BUSINESS_CATEGORY_OPTIONS, SERVICE_OPTIONS, labelFor } from "@/lib/leads";
import { LEAD_STATUS_LABELS, type LeadRow } from "@/lib/types";
import { formatDateTime } from "@/components/admin/lib/format";

export const dynamic = "force-dynamic";

/**
 * One CSV cell: neutralise spreadsheet formulas (=, +, -, @, tab, CR at the
 * start) by prefixing an apostrophe, then quote and escape double quotes.
 */
function cell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

const COLUMNS: { header: string; get: (l: LeadRow) => unknown }[] = [
  { header: "التاريخ", get: (l) => formatDateTime(l.created_at) },
  { header: "الاسم", get: (l) => l.name },
  { header: "اسم النشاط", get: (l) => l.business_name },
  { header: "الهاتف", get: (l) => l.phone },
  { header: "البريد الإلكتروني", get: (l) => l.email },
  { header: "نوع النشاط", get: (l) => (l.business_category ? labelFor(BUSINESS_CATEGORY_OPTIONS, l.business_category) : "") },
  { header: "الخدمة المطلوبة", get: (l) => (l.requested_service ? labelFor(SERVICE_OPTIONS, l.requested_service) : "") },
  { header: "الرسالة", get: (l) => l.message },
  { header: "الحالة", get: (l) => LEAD_STATUS_LABELS[l.status] ?? l.status },
  { header: "ملاحظات", get: (l) => l.notes },
  { header: "المصدر", get: (l) => l.source },
  { header: "ref", get: (l) => l.ref },
  { header: "utm_source", get: (l) => l.utm_source },
  { header: "utm_medium", get: (l) => l.utm_medium },
  { header: "utm_campaign", get: (l) => l.utm_campaign },
  { header: "المعرّف", get: (l) => l.id },
];

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
  } catch (err) {
    const status = err instanceof AuthError ? 401 : 500;
    return NextResponse.json(
      { error: status === 401 ? "غير مصرّح" : "خطأ في الخادم" },
      { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } },
    );
  }

  const sp = Object.fromEntries(request.nextUrl.searchParams.entries());
  const filters = parseLeadFilters(sp);
  let leads: LeadRow[];
  try {
    leads = await listLeadsForExport(filters);
  } catch (err) {
    console.error("[admin/leads/export] query failed", err);
    return NextResponse.json({ error: "تعذر تصدير البيانات" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }

  const lines = [COLUMNS.map((c) => cell(c.header)).join(",")];
  for (const lead of leads) lines.push(COLUMNS.map((c) => cell(c.get(lead))).join(","));
  const body = `﻿${lines.join("\r\n")}\r\n`;

  const date = new Date().toISOString().slice(0, 10);
  const suffix = filters.status ? `-${filters.status}` : "";
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads${suffix}-${date}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
