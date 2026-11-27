"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Check, Copy, Link2, RefreshCw, Save, Trash2 } from "lucide-react";
import { deleteMedia, replaceMedia, updateMedia } from "@/lib/actions/admin/media";
import { uploadFile, CLIENT_LIMITS } from "@/lib/upload-client";
import { MEDIA_FOLDERS, type MediaFolder, type MediaRow } from "@/lib/types";
import type { MediaUsage } from "@/lib/data/admin";
import { useAdminUi } from "./Providers";
import { precheck } from "./uploads";
import { MEDIA_FOLDER_LABELS } from "./lib/labels";
import { Alert, Field, ProgressBar, Spinner, buttonClass, inputClass } from "./ui";

export function CopyButton({ value, label = "نسخ الرابط" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={buttonClass("secondary", "sm")}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = value;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }}
    >
      {copied ? <Check className="size-4 text-emerald-600" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      {copied ? "تم النسخ" : label}
    </button>
  );
}

export function MediaDetails({ media, url, usage }: { media: MediaRow; url: string; usage: MediaUsage[] }) {
  const router = useRouter();
  const { toast, confirm } = useAdminUi();
  const [alt, setAlt] = useState(media.alt ?? "");
  const [folder, setFolder] = useState<MediaFolder>(media.folder);
  const [saving, startSaving] = useTransition();
  const [deleting, startDeleting] = useTransition();
  const [replaceProgress, setReplaceProgress] = useState<number | null>(null);
  const [replaceError, setReplaceError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const bucket = media.bucket;
  const dirty = alt !== (media.alt ?? "") || folder !== media.folder;

  const onSave = () =>
    startSaving(async () => {
      const res = await updateMedia({ id: media.id, alt, folder });
      if (!res.ok) toast(res.error, "error");
      else toast(res.message ?? "تم الحفظ");
    });

  const onDelete = async () => {
    const ok = await confirm({
      title: "حذف هذا الملف نهائياً؟",
      description: "سيُحذف الملف من التخزين ومن المكتبة، ولا يمكن التراجع عن ذلك.",
      confirmLabel: "حذف نهائياً",
    });
    if (!ok) return;
    startDeleting(async () => {
      const res = await deleteMedia(media.id);
      if (!res.ok) {
        toast(res.error, "error");
        return;
      }
      toast(res.message ?? "تم الحذف");
      router.replace("/admin/media");
    });
  };

  const onReplace = async (file: File) => {
    setReplaceError(null);
    const pre = precheck(file, bucket);
    if (pre) {
      setReplaceError(pre);
      return;
    }
    const ok = await confirm({
      title: "استبدال الملف؟",
      description:
        usage.length > 0
          ? `سيُرفع الملف الجديد ويحل محل القديم في ${usage.length} مكان، ثم يُحذف الملف القديم نهائياً.`
          : "سيُرفع الملف الجديد ويُحذف الملف القديم نهائياً.",
      confirmLabel: "رفع واستبدال",
      tone: "default",
    });
    if (!ok) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setReplaceProgress(0);
    try {
      const uploaded = await uploadFile(file, {
        bucket,
        folder: media.folder,
        alt: media.alt ?? undefined,
        signal: ctrl.signal,
        onProgress: (p) => setReplaceProgress(Math.min(p, 99)),
      });
      const res = await replaceMedia({ oldId: media.id, newId: uploaded.id });
      if (!res.ok) {
        setReplaceError(res.error);
        toast(res.error, "error");
        return;
      }
      toast(res.message ?? "تم الاستبدال");
      router.replace(`/admin/media/${uploaded.id}`);
    } catch (err) {
      const msg = ctrl.signal.aborted ? "تم إلغاء الرفع" : err instanceof Error ? err.message : "فشل الرفع";
      setReplaceError(msg);
    } finally {
      setReplaceProgress(null);
      abortRef.current = null;
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-line bg-white">
        <div className="border-b border-line px-4 py-3.5 sm:px-5">
          <h2 className="text-[15px] font-semibold">بيانات الملف</h2>
        </div>
        <div className="space-y-4 p-4 sm:p-5">
          <Field label="النص البديل (alt)" htmlFor="alt" hint="وصف قصير للصورة يساعد محركات البحث وقارئات الشاشة.">
            <input id="alt" value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={300} className={inputClass} />
          </Field>
          <Field label="المجلد" htmlFor="folder">
            <select id="folder" value={folder} onChange={(e) => setFolder(e.target.value as MediaFolder)} className={inputClass}>
              {MEDIA_FOLDERS.map((f) => (
                <option key={f} value={f}>
                  {MEDIA_FOLDER_LABELS[f]}
                </option>
              ))}
            </select>
          </Field>
          <button type="button" className={buttonClass("primary")} onClick={onSave} disabled={saving || !dirty}>
            {saving ? <Spinner /> : <Save className="size-4" aria-hidden />}
            حفظ
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-line bg-white">
        <div className="border-b border-line px-4 py-3.5 sm:px-5">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold">
            <Link2 className="size-4 text-muted" aria-hidden />
            الرابط العام
          </h2>
        </div>
        <div className="space-y-3 p-4 sm:p-5">
          <p className="ltr break-all rounded-lg bg-paper-2 px-3 py-2 text-left text-[12.5px]">{url}</p>
          <div className="flex flex-wrap gap-2">
            <CopyButton value={url} />
            <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
              فتح في نافذة جديدة
            </a>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-line bg-white">
        <div className="border-b border-line px-4 py-3.5 sm:px-5">
          <h2 className="text-[15px] font-semibold">أماكن الاستخدام</h2>
        </div>
        <div className="p-4 sm:p-5">
          {usage.length === 0 ? (
            <p className="text-sm text-muted">هذا الملف غير مستخدم حالياً في أي مكان.</p>
          ) : (
            <ul className="space-y-2">
              {usage.map((u, i) => (
                <li key={`${u.kind}-${i}`}>
                  <Link href={u.href} className="text-sm text-ink underline-offset-2 hover:underline">
                    {u.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-line bg-white">
        <div className="border-b border-line px-4 py-3.5 sm:px-5">
          <h2 className="text-[15px] font-semibold">استبدال الملف</h2>
          <p className="mt-0.5 text-[13px] leading-6 text-muted">
            ارفع نسخة جديدة؛ سيتم تحديث كل الأماكن التي تستخدم هذا الملف تلقائياً ثم حذف النسخة القديمة.
          </p>
        </div>
        <div className="space-y-3 p-4 sm:p-5">
          {replaceError ? <Alert tone="error">{replaceError}</Alert> : null}
          {replaceProgress !== null ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span>جارٍ رفع الملف الجديد…</span>
                <span className="ltr tabular-nums">{replaceProgress}%</span>
              </div>
              <ProgressBar value={replaceProgress} />
              <button type="button" className={buttonClass("secondary", "sm")} onClick={() => abortRef.current?.abort()}>
                إلغاء
              </button>
            </div>
          ) : (
            <button type="button" className={buttonClass("secondary")} onClick={() => fileRef.current?.click()}>
              <RefreshCw className="size-4" aria-hidden />
              اختيار ملف بديل
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept={CLIENT_LIMITS[bucket].accept}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void onReplace(f);
            }}
          />
        </div>
      </section>

      <section className="rounded-xl border border-red-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-[15px] font-semibold">حذف الملف</h2>
            <p className="mt-0.5 text-[13px] leading-6 text-muted">
              {usage.length > 0 ? "لا يمكن حذف ملف مستخدم. أزله أولاً من الأماكن المذكورة أعلاه." : "يُحذف الملف من التخزين ومن المكتبة نهائياً."}
            </p>
          </div>
          <button type="button" className={buttonClass("danger", "sm")} onClick={onDelete} disabled={deleting || usage.length > 0}>
            {deleting ? <Spinner /> : <Trash2 className="size-4" aria-hidden />}
            حذف
          </button>
        </div>
      </section>
    </div>
  );
}
