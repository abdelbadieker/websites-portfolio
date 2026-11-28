"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Clapperboard, Eye, ImagePlus, Library, Save, Trash2, Upload, X } from "lucide-react";
import { deleteVideo, discardPendingVideo, saveVideo } from "@/lib/actions/admin/video";
import { uploadFile, CLIENT_LIMITS } from "@/lib/upload-client";
import { formatBytes, publicMediaUrl } from "@/lib/media";
import type { MediaRow } from "@/lib/types";
import { useAdminUi } from "./Providers";
import { MediaPicker } from "./MediaPicker";
import { precheck } from "./uploads";
import { Alert, Badge, Card, CardHeader, Field, ProgressBar, Spinner, buttonClass, inputClass } from "./ui";
import { cn, formatDateTime } from "./lib/format";

export interface VideoManagerInitial {
  video: MediaRow | null;
  poster: MediaRow | null;
  title: string;
  description: string;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string | null;
}

type Upload = { kind: "video" | "poster"; progress: number; controller: AbortController; name: string; size: number };

export function VideoManager({ initial }: { initial: VideoManagerInitial }) {
  const { toast, confirm } = useAdminUi();
  const [saved, setSaved] = useState(initial);
  const [video, setVideo] = useState<MediaRow | null>(initial.video);
  const [poster, setPoster] = useState<MediaRow | null>(initial.poster);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [isPublished, setIsPublished] = useState(initial.isPublished);
  const [upload, setUpload] = useState<Upload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, startSaving] = useTransition();
  const videoInput = useRef<HTMLInputElement>(null);
  const posterInput = useRef<HTMLInputElement>(null);
  const maxMB = CLIENT_LIMITS.videos.maxMB;

  const pendingVideo = Boolean(video && video.id !== saved.video?.id);
  const dirty =
    pendingVideo ||
    (poster?.id ?? null) !== (saved.poster?.id ?? null) ||
    title !== saved.title ||
    description !== saved.description ||
    isPublished !== saved.isPublished;

  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty || Boolean(upload);
  }, [dirty, upload]);
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  const status: "none" | "unpublished" | "published" = !saved.video ? "none" : saved.isPublished ? "published" : "unpublished";
  const statusUi = {
    none: { label: "لا يوجد فيديو", tone: "neutral" as const, text: "لم يُرفع فيديو تعريفي بعد. تعرض الواجهة الرئيسية صور أحد أعمالكم إلى أن يُنشر الفيديو." },
    unpublished: { label: "مرفوع وغير منشور", tone: "warning" as const, text: "الفيديو محفوظ لكنه مخفي عن الزوار. فعّل النشر ثم احفظ لإظهاره." },
    published: { label: "منشور", tone: "success" as const, text: "الفيديو ظاهر للزوار في الصفحة الرئيسية." },
  }[status];

  const startUpload = async (file: File, kind: "video" | "poster") => {
    setError(null);
    const bucket = kind === "video" ? "videos" : "images";
    const pre = precheck(file, bucket);
    if (pre) {
      setError(pre);
      return;
    }
    const controller = new AbortController();
    setUpload({ kind, progress: 0, controller, name: file.name, size: file.size });
    try {
      const media = await uploadFile(file, {
        bucket,
        folder: kind === "video" ? "video" : "thumbnails",
        alt: kind === "video" ? title || "الفيديو التعريفي" : `صورة غلاف ${title || "الفيديو التعريفي"}`,
        signal: controller.signal,
        onProgress: (p) => setUpload((u) => (u ? { ...u, progress: Math.min(p, 99) } : u)),
      });
      if (kind === "video") {
        // A previous unsaved upload is no longer needed.
        if (video && video.id !== saved.video?.id) void discardPendingVideo(video.id);
        setVideo(media);
        toast("تم رفع الفيديو. اضغط «حفظ التغييرات» لاعتماده.", "info");
      } else {
        setPoster(media);
        toast("تم رفع صورة الغلاف");
      }
    } catch (err) {
      setError(controller.signal.aborted ? "تم إلغاء الرفع" : err instanceof Error ? err.message : "فشل الرفع");
    } finally {
      setUpload(null);
    }
  };

  const onSave = () =>
    startSaving(async () => {
      setError(null);
      const res = await saveVideo({
        video_media_id: video?.id ?? null,
        poster_media_id: poster?.id ?? null,
        title,
        description,
        is_published: isPublished && Boolean(video),
      });
      if (!res.ok) {
        setError(res.error);
        setFieldErrors(res.fieldErrors ?? {});
        toast(res.error, "error");
        return;
      }
      setFieldErrors({});
      const now = new Date().toISOString();
      setSaved({
        video,
        poster,
        title,
        description,
        isPublished: isPublished && Boolean(video),
        publishedAt: isPublished ? (saved.isPublished ? saved.publishedAt : now) : null,
        updatedAt: now,
      });
      toast(res.message ?? "تم الحفظ");
    });

  const onDiscardPending = () =>
    startSaving(async () => {
      if (!video || !pendingVideo) return;
      const res = await discardPendingVideo(video.id);
      if (!res.ok) toast(res.error, "error");
      setVideo(saved.video);
    });

  const onDelete = async () => {
    const ok = await confirm({
      title: "حذف الفيديو التعريفي؟",
      description: "سيُزال الفيديو من الموقع ويُلغى نشره، ويُحذف الملف من التخزين نهائياً إن لم يكن مستخدماً في مكان آخر.",
      confirmLabel: "حذف الفيديو",
    });
    if (!ok) return;
    startSaving(async () => {
      const res = await deleteVideo();
      if (!res.ok) {
        toast(res.error, "error");
        return;
      }
      setVideo(null);
      setIsPublished(false);
      setSaved((s) => ({ ...s, video: null, isPublished: false, publishedAt: null }));
      toast(res.message ?? "تم الحذف");
    });
  };

  const videoUrl = video ? publicMediaUrl(video.bucket, video.path) : null;
  const posterUrl = poster ? publicMediaUrl(poster.bucket, poster.path) : undefined;
  const busy = saving || Boolean(upload);

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-paper-2 text-ink-3">
              <Clapperboard className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold">حالة الفيديو</h2>
                <Badge tone={statusUi.tone}>{statusUi.label}</Badge>
                {dirty ? <Badge tone="warning">تغييرات غير محفوظة</Badge> : null}
              </div>
              <p className="mt-1 text-[13px] leading-6 text-muted">{statusUi.text}</p>
              {saved.publishedAt && status === "published" ? (
                <p className="text-[12.5px] text-muted">منشور منذ {formatDateTime(saved.publishedAt)}</p>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/admin/preview?video=1" target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
              <Eye className="size-4" aria-hidden />
              معاينة في الموقع
            </a>
          </div>
        </div>
      </Card>

      {error ? <Alert tone="error">{error}</Alert> : null}
      {pendingVideo ? (
        <Alert
          tone="warning"
          title="فيديو جديد بانتظار الحفظ"
          actions={
            <button type="button" className={buttonClass("secondary", "sm")} onClick={onDiscardPending} disabled={busy}>
              تجاهل الفيديو الجديد
            </button>
          }
        >
          {saved.video
            ? "سيحل الفيديو الجديد محل الحالي عند الحفظ، ويُحذف الفيديو القديم من التخزين."
            : "اضغط «حفظ التغييرات» لاعتماد الفيديو. يمكنك معاينته أدناه قبل النشر."}
        </Alert>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title="الفيديو"
            description={video ? `${formatBytes(video.size_bytes)} · ${video.mime_type}` : "ارفع ملف MP4 ليظهر في الواجهة الرئيسية للموقع."}
          />
          <div className="space-y-4 p-4 sm:p-5">
            {videoUrl ? (
              <video
                key={video?.id}
                src={videoUrl}
                poster={posterUrl}
                controls
                playsInline
                preload="metadata"
                className="aspect-video w-full rounded-xl bg-ink"
              />
            ) : (
              <div className="grid aspect-video w-full place-items-center rounded-xl border border-dashed border-line bg-paper text-center text-sm text-muted">
                <div>
                  <Clapperboard className="mx-auto mb-2 size-8" aria-hidden />
                  لا يوجد فيديو
                </div>
              </div>
            )}

            {upload?.kind === "video" ? (
              <div className="space-y-2 rounded-xl border border-line p-3">
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="ltr min-w-0 truncate text-right">{upload.name}</span>
                  <span className="ltr shrink-0 tabular-nums font-medium">{upload.progress}%</span>
                </div>
                <ProgressBar value={upload.progress} />
                <div className="flex items-center justify-between text-[12.5px] text-muted">
                  <span className="ltr">{formatBytes(upload.size)}</span>
                  <button type="button" className={buttonClass("secondary", "sm")} onClick={() => upload.controller.abort()}>
                    <X className="size-4" aria-hidden />
                    إلغاء الرفع
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={buttonClass("dark")} onClick={() => videoInput.current?.click()} disabled={busy}>
                  <Upload className="size-4" aria-hidden />
                  {video ? "استبدال الفيديو" : "رفع فيديو MP4"}
                </button>
                {saved.video ? (
                  <button type="button" className={buttonClass("danger")} onClick={onDelete} disabled={busy}>
                    <Trash2 className="size-4" aria-hidden />
                    حذف الفيديو
                  </button>
                ) : null}
              </div>
            )}
            <input
              ref={videoInput}
              type="file"
              accept="video/mp4"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void startUpload(f, "video");
              }}
            />
            <div className="rounded-xl bg-paper-2 p-3 text-[12.5px] leading-6 text-ink-3">
              <p>
                <strong>الحد الأقصى للحجم: {maxMB >= 1024 ? `${(maxMB / 1024).toFixed(maxMB % 1024 ? 1 : 0)} GB` : `${maxMB} MB`}.</strong> يُرفع الفيديو مباشرة إلى التخزين، ويمكن رفع ملفات كبيرة على اتصال جيد.
              </p>
              <p>
                للحصول على أفضل جودة بحجم مناسب: صيغة MP4 بترميز H.264، دقة 1080p، ومعدل بت بين 4 و6 Mbps (دقيقة واحدة ≈ 30–45 MB).
              </p>
            </div>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="صورة الغلاف" description="تظهر قبل تشغيل الفيديو. يُفضّل 1920×1080." />
            <div className="space-y-3 p-4 sm:p-5">
              {posterUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin preview
                <img src={posterUrl} alt="" className="aspect-video w-full rounded-lg border border-line object-cover" />
              ) : (
                <div className="grid aspect-video w-full place-items-center rounded-lg border border-dashed border-line bg-paper text-[13px] text-muted">
                  بدون صورة غلاف
                </div>
              )}
              {upload?.kind === "poster" ? (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[12.5px]">
                    <span>جارٍ رفع الصورة…</span>
                    <span className="ltr tabular-nums">{upload.progress}%</span>
                  </div>
                  <ProgressBar value={upload.progress} />
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={buttonClass("secondary", "sm")} onClick={() => posterInput.current?.click()} disabled={busy}>
                    <ImagePlus className="size-4" aria-hidden />
                    رفع صورة
                  </button>
                  <button type="button" className={buttonClass("secondary", "sm")} onClick={() => setPickerOpen(true)} disabled={busy}>
                    <Library className="size-4" aria-hidden />
                    من المكتبة
                  </button>
                  {poster ? (
                    <button type="button" className={buttonClass("ghost", "sm", "text-red-700")} onClick={() => setPoster(null)} disabled={busy}>
                      إزالة
                    </button>
                  ) : null}
                </div>
              )}
              {fieldErrors.poster ? <p className="text-[12.5px] text-red-700">{fieldErrors.poster}</p> : null}
              <input
                ref={posterInput}
                type="file"
                accept={CLIENT_LIMITS.images.accept}
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) void startUpload(f, "poster");
                }}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="النصوص والنشر" />
            <div className="space-y-4 p-4 sm:p-5">
              <Field label="عنوان الفيديو" htmlFor="v-title" error={fieldErrors.title}>
                <input id="v-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} className={inputClass} />
              </Field>
              <Field label="وصف قصير" htmlFor="v-desc" error={fieldErrors.description}>
                <textarea id="v-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} className={inputClass} />
              </Field>
              <label className={cn("flex items-start gap-3 rounded-xl border border-line p-3", !video && "opacity-60")}>
                <input
                  type="checkbox"
                  role="switch"
                  className="peer sr-only"
                  checked={isPublished && Boolean(video)}
                  disabled={!video}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                <span
                  aria-hidden
                  className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-paper-3 transition-colors peer-checked:bg-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-accent after:absolute after:start-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:-translate-x-5"
                />
                <span className="text-sm">
                  <span className="block font-medium">نشر الفيديو على الموقع</span>
                  <span className="block text-[12.5px] leading-5 text-muted">
                    {video ? "عند التفعيل والحفظ يظهر الفيديو للزوار مباشرة." : "ارفع فيديو أولاً لتتمكن من نشره."}
                  </span>
                </span>
              </label>
              <button type="button" className={buttonClass("primary", "md", "w-full")} onClick={onSave} disabled={busy || !dirty}>
                {saving ? <Spinner /> : <Save className="size-4" aria-hidden />}
                حفظ التغييرات
              </button>
            </div>
          </Card>
        </div>
      </div>

      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(items) => items[0] && setPoster(items[0])}
        kind="image"
        title="اختيار صورة غلاف من المكتبة"
        defaultFolder="thumbnails"
      />
    </div>
  );
}
