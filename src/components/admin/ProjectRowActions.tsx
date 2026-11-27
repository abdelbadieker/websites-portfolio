"use client";

import Link from "next/link";
import { useTransition } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { deleteProject, moveProject, setProjectStatus } from "@/lib/actions/admin/projects";
import { useAdminUi } from "./Providers";
import { Spinner, buttonClass } from "./ui";

export function ProjectRowActions({
  id,
  title,
  status,
  isFirst,
  isLast,
}: {
  id: string;
  title: string;
  status: "draft" | "published";
  isFirst: boolean;
  isLast: boolean;
}) {
  const { toast, confirm } = useAdminUi();
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) toast(res.error ?? "تعذر تنفيذ الإجراء", "error");
      else if (res.message) toast(res.message);
    });

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        className={buttonClass("ghost", "sm", "px-2")}
        disabled={pending || isFirst}
        onClick={() => run(() => moveProject(id, "up"))}
        aria-label={`تحريك «${title}» للأعلى`}
        title="للأعلى"
      >
        <ArrowUp className="size-4" />
      </button>
      <button
        type="button"
        className={buttonClass("ghost", "sm", "px-2")}
        disabled={pending || isLast}
        onClick={() => run(() => moveProject(id, "down"))}
        aria-label={`تحريك «${title}» للأسفل`}
        title="للأسفل"
      >
        <ArrowDown className="size-4" />
      </button>
      <button
        type="button"
        className={buttonClass(status === "published" ? "secondary" : "primary", "sm")}
        disabled={pending}
        onClick={() => run(() => setProjectStatus(id, status === "published" ? "draft" : "published"))}
      >
        {pending ? <Spinner /> : status === "published" ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        {status === "published" ? "إلغاء النشر" : "نشر"}
      </button>
      <Link href={`/admin/projects/${id}`} className={buttonClass("secondary", "sm")}>
        <Pencil className="size-4" aria-hidden />
        تعديل
      </Link>
      <button
        type="button"
        className={buttonClass("danger", "sm", "px-2")}
        disabled={pending}
        aria-label={`حذف «${title}»`}
        title="حذف"
        onClick={async () => {
          const ok = await confirm({
            title: `حذف المشروع «${title}»؟`,
            description: "سيُحذف المشروع وروابط صوره نهائياً. تبقى الصور نفسها في مكتبة الوسائط ويمكنك حذفها من هناك.",
            confirmLabel: "حذف المشروع",
          });
          if (ok) run(() => deleteProject(id));
        }}
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}
