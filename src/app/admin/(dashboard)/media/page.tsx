import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Images, Search } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { listMedia, MEDIA_PAGE_SIZE } from "@/lib/data/admin";
import { formatBytes } from "@/lib/media";
import { MEDIA_FOLDERS, type MediaFolder, type MediaKind } from "@/lib/types";
import { Badge, Card, CardHeader, EmptyState, PageHeader, buttonClass, inputClass } from "@/components/admin/ui";
import { MediaThumb } from "@/components/admin/MediaPicker";
import { MediaUploadPanel } from "@/components/admin/MediaUploadPanel";
import { MEDIA_FOLDER_LABELS } from "@/components/admin/lib/labels";
import { cn, formatDate } from "@/components/admin/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مكتبة الوسائط" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function MediaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage();
  const sp = await searchParams;
  const folderRaw = one(sp.folder);
  const folder = (MEDIA_FOLDERS as readonly string[]).includes(folderRaw) ? (folderRaw as MediaFolder) : null;
  const kindRaw = one(sp.kind);
  const kind = kindRaw === "image" || kindRaw === "video" ? (kindRaw as MediaKind) : null;
  const q = one(sp.q).slice(0, 80);
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const { items, total } = await listMedia({ folder, kind, q, page });
  const pages = Math.max(1, Math.ceil(total / MEDIA_PAGE_SIZE));

  const href = (p: number) => {
    const s = new URLSearchParams();
    if (folder) s.set("folder", folder);
    if (kind) s.set("kind", kind);
    if (q) s.set("q", q);
    if (p > 1) s.set("page", String(p));
    const str = s.toString();
    return `/admin/media${str ? `?${str}` : ""}`;
  };
  const filtered = Boolean(folder || kind || q);

  return (
    <>
      <PageHeader title="مكتبة الوسائط" description="كل الصور والفيديوهات المرفوعة. يمكن استخدام الملف الواحد في أكثر من مكان." />

      <Card className="mb-6">
        <CardHeader title="رفع صور جديدة" description="يمكنك اختيار عدة صور دفعة واحدة؛ يظهر تقدم رفع كل ملف على حدة." />
        <div className="p-4 sm:p-5">
          <MediaUploadPanel defaultFolder={folder ?? "general"} />
        </div>
      </Card>

      <Card>
        <form method="get" action="/admin/media" className="flex flex-wrap items-end gap-2 border-b border-line p-4 sm:px-5">
          <div className="relative min-w-48 flex-1">
            <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted" aria-hidden />
            <input name="q" defaultValue={q} placeholder="ابحث في النص البديل…" className={cn(inputClass, "ps-9")} aria-label="بحث" />
          </div>
          <select name="folder" defaultValue={folder ?? ""} className={cn(inputClass, "w-auto")} aria-label="المجلد">
            <option value="">كل المجلدات</option>
            {MEDIA_FOLDERS.map((f) => (
              <option key={f} value={f}>
                {MEDIA_FOLDER_LABELS[f]}
              </option>
            ))}
          </select>
          <select name="kind" defaultValue={kind ?? ""} className={cn(inputClass, "w-auto")} aria-label="النوع">
            <option value="">كل الأنواع</option>
            <option value="image">صور</option>
            <option value="video">فيديو</option>
          </select>
          <button type="submit" className={buttonClass("dark")}>
            تصفية
          </button>
          {filtered ? (
            <Link href="/admin/media" className={buttonClass("ghost")}>
              مسح
            </Link>
          ) : null}
        </form>

        {items.length === 0 ? (
          <EmptyState
            icon={Images}
            title={filtered ? "لا توجد ملفات مطابقة" : "المكتبة فارغة"}
            description={filtered ? "جرّب تغيير معايير التصفية." : "ارفع صوراً من الأعلى لتستخدمها في المشاريع والإعدادات."}
          />
        ) : (
          <>
            <p className="px-4 pt-4 text-[13px] text-muted sm:px-5">{total} ملف</p>
            <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:px-5 lg:grid-cols-4 xl:grid-cols-5">
              {items.map((m) => (
                <li key={m.id}>
                  <Link href={`/admin/media/${m.id}`} className="group block overflow-hidden rounded-xl border border-line bg-white transition hover:border-ink/25 hover:shadow-sm">
                    <MediaThumb media={m} className="aspect-square w-full" />
                    <div className="space-y-1 p-2.5">
                      <p className="truncate text-[13px] font-medium text-ink">{m.alt || <span className="text-muted">بدون نص بديل</span>}</p>
                      <div className="flex flex-wrap items-center gap-1 text-[11.5px] text-muted">
                        <Badge className="text-[11px]">{MEDIA_FOLDER_LABELS[m.folder] ?? m.folder}</Badge>
                        <span className="ltr">{formatBytes(m.size_bytes)}</span>
                        <span>· {formatDate(m.created_at)}</span>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            {pages > 1 ? (
              <nav className="flex items-center justify-between gap-2 border-t border-line px-4 py-3 sm:px-5" aria-label="الصفحات">
                {page > 1 ? (
                  <Link href={href(page - 1)} className={buttonClass("secondary", "sm")}>
                    <ChevronRight className="size-4" aria-hidden />
                    السابق
                  </Link>
                ) : (
                  <span />
                )}
                <span className="text-[13px] text-muted">
                  صفحة {page} من {pages}
                </span>
                {page < pages ? (
                  <Link href={href(page + 1)} className={buttonClass("secondary", "sm")}>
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
