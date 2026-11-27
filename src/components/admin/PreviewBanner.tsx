"use client";

import Link from "next/link";
import { useTransition } from "react";
import { ArrowRight, Eye, Rocket } from "lucide-react";
import { publishConfig } from "@/lib/actions/admin/config";
import { setProjectStatus } from "@/lib/actions/admin/projects";
import { useAdminUi } from "./Providers";
import { Spinner, buttonClass } from "./ui";
import { cn } from "./lib/format";

function Toggle({ href, on, label }: { href: string; on: boolean; label: string }) {
  return (
    <Link
      href={href}
      replace
      scroll={false}
      className={cn(
        "inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[12.5px] font-medium transition-colors",
        on ? "border-white/40 bg-white text-ink" : "border-white/25 text-white/85 hover:bg-white/10",
      )}
      aria-pressed={on}
    >
      <span className={cn("size-2 rounded-full", on ? "bg-emerald-500" : "bg-white/40")} aria-hidden />
      {label}
    </Link>
  );
}

export function SitePreviewBanner({
  drafts,
  video,
  contentDirty,
  settingsDirty,
  canPublishSettings,
}: {
  drafts: boolean;
  video: boolean;
  contentDirty: boolean;
  settingsDirty: boolean;
  canPublishSettings: boolean;
}) {
  const { toast } = useAdminUi();
  const [pending, start] = useTransition();
  const qs = (d: boolean, v: boolean) => {
    const p = new URLSearchParams();
    if (d) p.set("drafts", "1");
    if (v) p.set("video", "1");
    const s = p.toString();
    return `/admin/preview${s ? `?${s}` : ""}`;
  };
  const publish = (key: "content" | "settings") =>
    start(async () => {
      const res = await publishConfig(key);
      if (!res.ok) toast(res.error, "error");
      else toast(res.message ?? "تم النشر");
    });

  return (
    <div className="sticky top-0 z-[100] border-b border-black/20 bg-ink text-white shadow-md" role="region" aria-label="شريط المعاينة">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
        <Link href="/admin" className="inline-flex items-center gap-1.5 text-[13px] text-white/80 hover:text-white">
          <ArrowRight className="size-4" aria-hidden />
          لوحة التحكم
        </Link>
        <p className="flex min-w-0 flex-1 items-center gap-2 text-[13px] leading-6">
          <Eye className="size-4 shrink-0 text-amber-300" aria-hidden />
          <span>
            <strong className="font-semibold">معاينة المسودة</strong> — هذه الصفحة تعرض المحتوى والإعدادات غير المنشورة ولا يراها الزوار.
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Toggle href={qs(!drafts, video)} on={drafts} label="المشاريع غير المنشورة" />
          <Toggle href={qs(drafts, !video)} on={video} label="الفيديو غير المنشور" />
          <button
            type="button"
            disabled={pending || !contentDirty}
            onClick={() => publish("content")}
            className={buttonClass("primary", "sm")}
            title={contentDirty ? undefined : "لا توجد تغييرات غير منشورة في المحتوى"}
          >
            {pending ? <Spinner /> : <Rocket className="size-4" aria-hidden />}
            نشر المحتوى
          </button>
          {canPublishSettings ? (
            <button
              type="button"
              disabled={pending || !settingsDirty}
              onClick={() => publish("settings")}
              className={buttonClass("primary", "sm")}
              title={settingsDirty ? undefined : "لا توجد تغييرات غير منشورة في الإعدادات"}
            >
              {pending ? <Spinner /> : <Rocket className="size-4" aria-hidden />}
              نشر الإعدادات
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function ProjectPreviewBanner({ id, status }: { id: string; status: "draft" | "published" }) {
  const { toast } = useAdminUi();
  const [pending, start] = useTransition();
  return (
    <div className="sticky top-0 z-[100] border-b border-black/20 bg-ink text-white shadow-md" role="region" aria-label="شريط المعاينة">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
        <Link href={`/admin/projects/${id}`} className="inline-flex items-center gap-1.5 text-[13px] text-white/80 hover:text-white">
          <ArrowRight className="size-4" aria-hidden />
          العودة إلى التعديل
        </Link>
        <p className="flex min-w-0 flex-1 items-center gap-2 text-[13px] leading-6">
          <Eye className="size-4 shrink-0 text-amber-300" aria-hidden />
          {status === "published" ? (
            <span>
              <strong className="font-semibold">معاينة</strong> — هذا المشروع منشور ويراه الزوار.
            </span>
          ) : (
            <span>
              <strong className="font-semibold">معاينة — غير منشور</strong>. هكذا سيظهر المشروع للزوار بعد النشر.
            </span>
          )}
        </p>
        {status === "draft" ? (
          <button
            type="button"
            disabled={pending}
            className={buttonClass("primary", "sm")}
            onClick={() =>
              start(async () => {
                const res = await setProjectStatus(id, "published");
                if (!res.ok) toast(res.error, "error");
                else toast(res.message ?? "تم النشر");
              })
            }
          >
            {pending ? <Spinner /> : <Rocket className="size-4" aria-hidden />}
            نشر المشروع
          </button>
        ) : null}
      </div>
    </div>
  );
}
