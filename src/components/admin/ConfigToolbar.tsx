"use client";

import { Eye, Rocket, Save, Undo2 } from "lucide-react";
import { Badge, Spinner, buttonClass } from "./ui";

/** Sticky save / preview / publish / discard bar for draft-based editors. */
export function ConfigToolbar({
  title,
  localDirty,
  draftDiffers,
  pending,
  readOnly,
  onSave,
  onPublish,
  onDiscard,
  previewHref = "/admin/preview",
}: {
  title: string;
  localDirty: boolean;
  draftDiffers: boolean;
  pending: "save" | "publish" | "discard" | null;
  readOnly?: boolean;
  onSave: () => void;
  onPublish: () => void;
  onDiscard: () => void;
  previewHref?: string;
}) {
  const busy = pending !== null;
  return (
    <div className="sticky top-14 z-10 -mx-4 flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-8 lg:px-8">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="text-[14px] font-semibold">{title}</span>
        {localDirty ? (
          <Badge tone="warning">تغييرات غير محفوظة</Badge>
        ) : draftDiffers ? (
          <Badge tone="info">مسودة غير منشورة</Badge>
        ) : (
          <Badge tone="success">مطابق للمنشور</Badge>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <a href={previewHref} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
          <Eye className="size-4" aria-hidden />
          معاينة
        </a>
        {!readOnly ? (
          <>
            <button
              type="button"
              className={buttonClass("ghost", "sm")}
              onClick={onDiscard}
              disabled={busy || (!draftDiffers && !localDirty)}
              title="إرجاع المسودة إلى النسخة المنشورة"
            >
              {pending === "discard" ? <Spinner /> : <Undo2 className="size-4" aria-hidden />}
              تجاهل التغييرات
            </button>
            <button type="button" className={buttonClass("secondary", "sm")} onClick={onSave} disabled={busy || !localDirty}>
              {pending === "save" ? <Spinner /> : <Save className="size-4" aria-hidden />}
              حفظ المسودة
            </button>
            <button
              type="button"
              className={buttonClass("primary", "sm")}
              onClick={onPublish}
              disabled={busy || (!draftDiffers && !localDirty)}
            >
              {pending === "publish" ? <Spinner /> : <Rocket className="size-4" aria-hidden />}
              نشر التغييرات
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
