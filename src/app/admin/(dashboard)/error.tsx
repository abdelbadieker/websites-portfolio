"use client";

import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { buttonClass } from "@/components/admin/ui";

export default function DashboardError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-line bg-white p-6 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-red-50 text-red-600">
        <TriangleAlert className="size-6" aria-hidden />
      </span>
      <h1 className="mt-4 text-lg font-semibold">تعذر تحميل هذه الصفحة</h1>
      <p className="mt-1 text-sm leading-7 text-muted">
        حدث خطأ أثناء جلب البيانات. تحقق من الاتصال ثم أعد المحاولة. إذا تكرر الخطأ، فقد تكون إعدادات قاعدة البيانات غير مكتملة.
      </p>
      {error.digest ? <p className="ltr mt-2 text-xs text-muted">Ref: {error.digest}</p> : null}
      <div className="mt-5 flex justify-center gap-2">
        <button type="button" className={buttonClass("dark")} onClick={() => unstable_retry()}>
          <RotateCcw className="size-4" aria-hidden />
          إعادة المحاولة
        </button>
        <a href="/admin" className={buttonClass("secondary")}>
          العودة إلى نظرة عامة
        </a>
      </div>
    </div>
  );
}
