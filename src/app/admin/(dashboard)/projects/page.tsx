import type { Metadata } from "next";
import Link from "next/link";
import { FolderKanban, ImageOff, Plus } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { listProjects } from "@/lib/data/admin";
import { CATEGORY_LABELS } from "@/lib/types";
import { Badge, Card, EmptyState, PageHeader, buttonClass } from "@/components/admin/ui";
import { ProjectRowActions } from "@/components/admin/ProjectRowActions";
import { formatDateTime } from "@/components/admin/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "المشاريع" };

export default async function ProjectsPage() {
  await requireAdminPage();
  const projects = await listProjects();
  const published = projects.filter((p) => p.status === "published").length;

  return (
    <>
      <PageHeader
        title="المشاريع"
        description={`${projects.length} مشروع · ${published} منشور. الترتيب هنا هو نفس ترتيب ظهورها في الموقع.`}
        actions={
          <Link href="/admin/projects/new" className={buttonClass("primary")}>
            <Plus className="size-4" aria-hidden />
            مشروع جديد
          </Link>
        }
      />
      <Card>
        {projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="لا توجد مشاريع بعد"
            description="أضف أول مشروع مع لقطات الشاشة ووصفه، واحفظه كمسودة ثم انشره عندما يكون جاهزاً."
            action={
              <Link href="/admin/projects/new" className={buttonClass("primary")}>
                <Plus className="size-4" aria-hidden />
                إضافة مشروع
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {projects.map((p, i) => (
              <li key={p.id} className="flex flex-col gap-3 px-4 py-3 sm:px-5 md:flex-row md:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="w-6 shrink-0 text-center text-[12px] tabular-nums text-muted" title="الترتيب">
                    {i + 1}
                  </span>
                  <Link href={`/admin/projects/${p.id}`} className="shrink-0">
                    {p.thumbUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail
                      <img src={p.thumbUrl} alt="" loading="lazy" className="h-14 w-20 rounded-md border border-line bg-paper-2 object-cover" />
                    ) : (
                      <span className="grid h-14 w-20 place-items-center rounded-md border border-dashed border-line bg-paper text-muted">
                        <ImageOff className="size-5" aria-hidden />
                      </span>
                    )}
                  </Link>
                  <div className="min-w-0">
                    <Link href={`/admin/projects/${p.id}`} className="block truncate font-medium text-ink hover:underline">
                      {p.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
                      <Badge tone={p.status === "published" ? "success" : "neutral"}>{p.status === "published" ? "منشور" : "مسودة"}</Badge>
                      <span>{CATEGORY_LABELS[p.category] ?? p.category}</span>
                      <span>·</span>
                      <span>{p.imageCount} صورة</span>
                      <span>·</span>
                      <span>آخر تعديل {formatDateTime(p.updated_at)}</span>
                    </div>
                  </div>
                </div>
                <ProjectRowActions id={p.id} title={p.title} status={p.status} isFirst={i === 0} isLast={i === projects.length - 1} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
