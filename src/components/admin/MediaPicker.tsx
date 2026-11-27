"use client";

// Modal for choosing existing files from the media library.
import { useCallback, useEffect, useState, useTransition } from "react";
import { Check, Film, Search, X } from "lucide-react";
import { listMediaForPicker } from "@/lib/actions/admin/media";
import { formatBytes, publicMediaUrl } from "@/lib/media";
import { MEDIA_FOLDERS, type MediaFolder, type MediaRow } from "@/lib/types";
import { MEDIA_FOLDER_LABELS } from "./lib/labels";
import { Spinner, buttonClass, inputClass } from "./ui";
import { cn } from "./lib/format";

export function MediaThumb({ media, className }: { media: Pick<MediaRow, "bucket" | "path" | "kind" | "alt">; className?: string }) {
  const url = publicMediaUrl(media.bucket, media.path);
  if (media.kind === "video") {
    return (
      <div className={cn("grid place-items-center bg-ink text-paper", className)}>
        <Film className="size-6 opacity-80" aria-hidden />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- admin thumbnails of arbitrary storage files
    <img src={url} alt={media.alt ?? ""} loading="lazy" decoding="async" className={cn("bg-paper-2 object-cover", className)} />
  );
}

export function MediaPicker({
  open,
  onClose,
  onSelect,
  kind = "image",
  multiple = false,
  excludeIds = [],
  title,
  defaultFolder = null,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (items: MediaRow[]) => void;
  kind?: "image" | "video";
  multiple?: boolean;
  excludeIds?: string[];
  title?: string;
  defaultFolder?: MediaFolder | null;
}) {
  const [items, setItems] = useState<MediaRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [folder, setFolder] = useState<MediaFolder | null>(defaultFolder);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Map<string, MediaRow>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [loading, startLoading] = useTransition();

  const load = useCallback(
    (nextPage: number, append: boolean) => {
      startLoading(async () => {
        const res = await listMediaForPicker({ kind, folder, q: query || null, page: nextPage });
        if (!res.ok || !res.data) {
          setError(res.ok ? "تعذر تحميل الملفات" : res.error);
          return;
        }
        const data = res.data;
        setError(null);
        setTotal(data.total);
        setPage(data.page);
        setItems((cur) => (append ? [...cur, ...data.items] : data.items));
      });
    },
    [kind, folder, query],
  );

  useEffect(() => {
    if (open) load(1, false);
  }, [open, load]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const excluded = new Set(excludeIds);
  const toggle = (m: MediaRow) => {
    if (!multiple) {
      onSelect([m]);
      onClose();
      return;
    }
    setSelected((cur) => {
      const next = new Map(cur);
      if (next.has(m.id)) next.delete(m.id);
      else next.set(m.id, m);
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-end justify-center bg-ink/40 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title ?? "اختيار من مكتبة الوسائط"}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col rounded-t-2xl border border-line bg-white shadow-xl sm:rounded-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 className="font-semibold">{title ?? (kind === "video" ? "اختيار فيديو من المكتبة" : "اختيار صور من المكتبة")}</h2>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-paper-2" aria-label="إغلاق">
            <X className="size-5" />
          </button>
        </div>

        <form
          className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(q.trim());
          }}
        >
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث في النص البديل…"
              className={cn(inputClass, "ps-9")}
              aria-label="بحث"
            />
          </div>
          <select
            value={folder ?? ""}
            onChange={(e) => setFolder((e.target.value || null) as MediaFolder | null)}
            className={cn(inputClass, "w-auto")}
            aria-label="المجلد"
          >
            <option value="">كل المجلدات</option>
            {MEDIA_FOLDERS.map((f) => (
              <option key={f} value={f}>
                {MEDIA_FOLDER_LABELS[f]}
              </option>
            ))}
          </select>
          <button type="submit" className={buttonClass("secondary")}>
            بحث
          </button>
        </form>

        <div className="min-h-48 flex-1 overflow-y-auto p-4">
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          {!error && items.length === 0 && !loading ? (
            <p className="py-10 text-center text-sm text-muted">لا توجد ملفات مطابقة. ارفع ملفات جديدة من مكتبة الوسائط أو من هذه الصفحة.</p>
          ) : null}
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {items.map((m) => {
              const isExcluded = excluded.has(m.id);
              const isSelected = selected.has(m.id);
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    disabled={isExcluded}
                    onClick={() => toggle(m)}
                    aria-pressed={isSelected}
                    className={cn(
                      "group relative block w-full overflow-hidden rounded-lg border text-start transition",
                      isSelected ? "border-accent ring-2 ring-accent" : "border-line hover:border-ink/30",
                      isExcluded && "cursor-not-allowed opacity-45",
                    )}
                  >
                    <MediaThumb media={m} className="aspect-[4/3] w-full" />
                    <span className="block truncate px-2 py-1.5 text-[12px] text-muted">
                      {m.alt || "بدون وصف"} · <span className="ltr">{formatBytes(m.size_bytes)}</span>
                    </span>
                    {isSelected ? (
                      <span className="absolute end-2 top-2 grid size-6 place-items-center rounded-full bg-accent text-accent-ink">
                        <Check className="size-4" />
                      </span>
                    ) : null}
                    {isExcluded ? (
                      <span className="absolute inset-x-2 top-2 rounded bg-white/90 px-1.5 py-0.5 text-center text-[11px]">مضاف مسبقاً</span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          {loading ? (
            <div className="flex justify-center py-6 text-muted">
              <Spinner className="size-5" />
            </div>
          ) : items.length < total ? (
            <div className="mt-4 flex justify-center">
              <button type="button" className={buttonClass("secondary", "sm")} onClick={() => load(page + 1, true)}>
                عرض المزيد ({items.length} من {total})
              </button>
            </div>
          ) : null}
        </div>

        {multiple ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
            <span className="text-sm text-muted">تم اختيار {selected.size}</span>
            <div className="flex gap-2">
              <button type="button" className={buttonClass("secondary")} onClick={onClose}>
                إلغاء
              </button>
              <button
                type="button"
                className={buttonClass("primary")}
                disabled={selected.size === 0}
                onClick={() => {
                  onSelect([...selected.values()]);
                  setSelected(new Map());
                  onClose();
                }}
              >
                إضافة المحدد
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
