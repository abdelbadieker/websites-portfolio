"use client";

// Multi-file upload queue with per-file progress, built on uploadFile()
// (direct-to-storage upload + server re-validation).
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Upload, X } from "lucide-react";
import { uploadFile, CLIENT_LIMITS } from "@/lib/upload-client";
import { formatBytes } from "@/lib/media";
import type { MediaFolder, MediaRow } from "@/lib/types";
import { ProgressBar } from "./ui";
import { cn } from "./lib/format";

export type UploadStatus = "queued" | "uploading" | "done" | "error" | "canceled";

export interface UploadItem {
  id: string;
  name: string;
  size: number;
  progress: number;
  status: UploadStatus;
  error?: string;
  media?: MediaRow;
}

const IMAGE_TYPES_LABEL = "JPG، PNG، WebP، AVIF، GIF، ICO";

/** Validate before uploading so the admin gets a clear, specific message. */
export function precheck(file: File, bucket: "images" | "videos"): string | null {
  const limit = CLIENT_LIMITS[bucket];
  const allowed = limit.accept.split(",");
  if (!allowed.includes(file.type)) {
    return bucket === "videos"
      ? `«${file.name}»: صيغة غير مدعومة. يجب أن يكون الفيديو بصيغة MP4.`
      : `«${file.name}»: صيغة غير مدعومة. الصيغ المسموحة: ${IMAGE_TYPES_LABEL}.`;
  }
  if (file.size > limit.maxMB * 1024 * 1024) {
    return `«${file.name}»: الحجم ${formatBytes(file.size)} يتجاوز الحد المسموح (${limit.maxMB} MB).`;
  }
  return null;
}

interface QueueOptions {
  bucket: "images" | "videos";
  folder: MediaFolder;
  concurrency?: number;
  onUploaded?: (media: MediaRow) => void;
  onAllDone?: (uploaded: MediaRow[]) => void;
}

/** Mutable queue state shared by the hook's callbacks (never rendered directly). */
interface QueueState {
  opts: QueueOptions;
  running: number;
  queue: string[];
  files: Map<string, File>;
  controllers: Map<string, AbortController>;
  batch: MediaRow[];
  patch: (id: string, p: Partial<UploadItem>) => void;
}

function runQueue(q: QueueState) {
  const { concurrency = 3 } = q.opts;
  while (q.running < concurrency && q.queue.length > 0) {
    const id = q.queue.shift() as string;
    const file = q.files.get(id);
    if (!file) continue;
    q.running += 1;
    const ctrl = new AbortController();
    q.controllers.set(id, ctrl);
    q.patch(id, { status: "uploading" });
    uploadFile(file, {
      bucket: q.opts.bucket,
      folder: q.opts.folder,
      signal: ctrl.signal,
      onProgress: (p) => q.patch(id, { progress: Math.min(p, 99) }),
    })
      .then((media) => {
        q.patch(id, { status: "done", progress: 100, media });
        q.batch.push(media);
        q.opts.onUploaded?.(media);
      })
      .catch((err: unknown) => {
        const aborted = ctrl.signal.aborted;
        q.patch(id, {
          status: aborted ? "canceled" : "error",
          error: aborted ? "تم الإلغاء" : err instanceof Error ? err.message : "فشل الرفع",
        });
      })
      .finally(() => {
        q.running -= 1;
        q.controllers.delete(id);
        q.files.delete(id);
        runQueue(q);
        if (q.running === 0 && q.queue.length === 0 && q.batch.length > 0) {
          const done = q.batch;
          q.batch = [];
          q.opts.onAllDone?.(done);
        }
      });
  }
}

export function useUploadQueue(opts: QueueOptions) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const patch = useCallback((id: string, p: Partial<UploadItem>) => {
    setItems((list) => list.map((it) => (it.id === id ? { ...it, ...p } : it)));
  }, []);
  const stateRef = useRef<QueueState | null>(null);
  useEffect(() => {
    if (stateRef.current) stateRef.current.opts = opts;
  });
  const getState = useCallback((): QueueState => {
    if (!stateRef.current) {
      stateRef.current = { opts, running: 0, queue: [], files: new Map(), controllers: new Map(), batch: [], patch };
    }
    return stateRef.current;
  }, [opts, patch]);

  const addFiles = useCallback(
    (list: FileList | File[]) => {
      const arr = Array.from(list);
      if (arr.length === 0) return;
      const q = getState();
      const next: UploadItem[] = arr.map((file) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const error = precheck(file, q.opts.bucket);
        if (!error) {
          q.files.set(id, file);
          q.queue.push(id);
        }
        return { id, name: file.name, size: file.size, progress: 0, status: error ? "error" : "queued", error: error ?? undefined };
      });
      setItems((cur) => [...next, ...cur].slice(0, 100));
      runQueue(q);
    },
    [getState],
  );

  const cancel = useCallback(
    (id: string) => {
      const q = getState();
      const ctrl = q.controllers.get(id);
      if (ctrl) ctrl.abort();
      else {
        q.files.delete(id);
        q.queue = q.queue.filter((x) => x !== id);
        patch(id, { status: "canceled", error: "تم الإلغاء" });
      }
    },
    [getState, patch],
  );

  const clearFinished = useCallback(() => {
    setItems((list) => list.filter((i) => i.status === "queued" || i.status === "uploading"));
  }, []);

  const busy = items.some((i) => i.status === "queued" || i.status === "uploading");
  return { items, addFiles, cancel, clearFinished, busy };
}

export function Dropzone({
  accept,
  multiple = true,
  disabled,
  onFiles,
  title,
  hint,
  compact,
}: {
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  onFiles: (files: FileList) => void;
  title?: ReactNode;
  hint?: ReactNode;
  compact?: boolean;
}) {
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div
      onDragOver={(e) => {
        if (disabled || !e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        if (disabled || e.dataTransfer.files.length === 0) return;
        e.preventDefault();
        setOver(false);
        onFiles(e.dataTransfer.files);
      }}
      className={cn(
        "relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed text-center transition-colors",
        compact ? "px-4 py-5" : "px-6 py-8",
        over ? "border-accent bg-accent-soft" : "border-line bg-paper/60",
        disabled && "opacity-60",
      )}
    >
      <Upload className="size-6 text-muted" aria-hidden />
      <p className="mt-2 text-sm font-medium text-ink">{title ?? "اسحب الملفات وأفلتها هنا"}</p>
      <p className="mt-0.5 text-[12.5px] text-muted">{hint}</p>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="mt-3 rounded-lg border border-line bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-paper-2 disabled:cursor-not-allowed"
      >
        اختيار ملفات من جهازك
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

export function UploadList({
  items,
  onCancel,
  onClear,
}: {
  items: UploadItem[];
  onCancel: (id: string) => void;
  onClear?: () => void;
}) {
  if (items.length === 0) return null;
  const finished = items.some((i) => i.status === "done" || i.status === "error" || i.status === "canceled");
  return (
    <div className="mt-3 space-y-2">
      {items.map((it) => (
        <div key={it.id} className="rounded-lg border border-line bg-white px-3 py-2.5">
          <div className="flex items-center gap-2 text-[13px]">
            {it.status === "done" ? (
              <CircleCheck className="size-4 shrink-0 text-emerald-600" aria-hidden />
            ) : it.status === "error" || it.status === "canceled" ? (
              <CircleAlert className="size-4 shrink-0 text-red-600" aria-hidden />
            ) : null}
            <span className="ltr min-w-0 flex-1 truncate text-right">{it.name}</span>
            <span className="ltr shrink-0 text-muted">{formatBytes(it.size)}</span>
            {it.status === "uploading" || it.status === "queued" ? (
              <>
                <span className="ltr w-10 shrink-0 text-left tabular-nums text-muted">{it.progress}%</span>
                <button type="button" onClick={() => onCancel(it.id)} className="text-muted hover:text-red-700" aria-label={`إلغاء رفع ${it.name}`}>
                  <X className="size-4" />
                </button>
              </>
            ) : null}
          </div>
          {it.status === "uploading" || it.status === "queued" ? (
            <div className="mt-2">
              <ProgressBar value={it.progress} />
            </div>
          ) : it.error ? (
            <p className="mt-1 text-[12.5px] text-red-700">{it.error}</p>
          ) : it.status === "done" ? (
            <p className="mt-1 text-[12.5px] text-emerald-700">تم الرفع</p>
          ) : null}
        </div>
      ))}
      {finished && onClear ? (
        <button type="button" onClick={onClear} className="text-[12.5px] text-muted underline-offset-2 hover:text-ink hover:underline">
          إخفاء الملفات المنتهية
        </button>
      ) : null}
    </div>
  );
}
