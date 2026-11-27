"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  Library,
  Plus,
  Save,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { saveProject, setProjectStatus, deleteProject } from "@/lib/actions/admin/projects";
import { CLIENT_LIMITS } from "@/lib/upload-client";
import { CATEGORY_LABELS, PROJECT_CATEGORIES, type ImageDevice, type MediaRow, type ProjectCategory, type ProjectFeature } from "@/lib/types";
import { Alert, Badge, Card, CardHeader, Field, Spinner, buttonClass, inputClass } from "./ui";
import { useAdminUi } from "./Providers";
import { MediaPicker, MediaThumb } from "./MediaPicker";
import { Dropzone, UploadList, useUploadQueue } from "./uploads";
import { SLUG_RE, isLatinText, slugify } from "./lib/slug";
import { cn } from "./lib/format";

export interface ProjectFormImage {
  media: MediaRow;
  caption: string;
  device: ImageDevice;
}

export interface ProjectFormValue {
  id: string | null;
  title: string;
  slug: string;
  category: ProjectCategory;
  summary: string;
  description: string;
  features: ProjectFeature[];
  technologies: string[];
  liveUrl: string;
  coverId: string | null;
  images: ProjectFormImage[];
}

const DEVICE_LABELS: Record<ImageDevice, string> = { desktop: "حاسوب", mobile: "هاتف", other: "أخرى" };

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function serialise(v: ProjectFormValue) {
  return JSON.stringify({ ...v, images: v.images.map((i) => [i.media.id, i.caption, i.device]) });
}

export function ProjectForm({ initial, status }: { initial: ProjectFormValue; status: "draft" | "published" | null }) {
  const router = useRouter();
  const { toast, confirm } = useAdminUi();
  const [v, setV] = useState<ProjectFormValue>(initial);
  const [saved, setSaved] = useState(() => serialise(initial));
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [techDraft, setTechDraft] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [saving, startSaving] = useTransition();
  const [toggling, startToggling] = useTransition();

  const dirty = serialise(v) !== saved;
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  const set = <K extends keyof ProjectFormValue>(key: K, value: ProjectFormValue[K]) => setV((cur) => ({ ...cur, [key]: value }));

  const addImages = (media: MediaRow[]) =>
    setV((cur) => {
      const have = new Set(cur.images.map((i) => i.media.id));
      const added = media.filter((m) => m.kind === "image" && !have.has(m.id)).map((m) => ({ media: m, caption: "", device: "desktop" as ImageDevice }));
      return { ...cur, images: [...cur.images, ...added], coverId: cur.coverId ?? added[0]?.media.id ?? null };
    });

  const uploads = useUploadQueue({ bucket: "images", folder: "projects", onUploaded: (m) => addImages([m]) });

  const autoSlug = useMemo(() => (isLatinText(v.title) ? slugify(v.title) : ""), [v.title]);
  const effectiveSlug = slugTouched ? v.slug : v.slug || autoSlug;
  const slugError =
    errors.slug ??
    (effectiveSlug && !SLUG_RE.test(effectiveSlug) ? "استخدم أحرفاً إنجليزية صغيرة وأرقاماً وشرطات فقط" : undefined);

  const addTech = (raw: string) => {
    const parts = raw
      .split(/[,،\n]/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setV((cur) => ({ ...cur, technologies: [...new Set([...cur.technologies, ...parts])].slice(0, 40) }));
    setTechDraft("");
  };

  const payload = () => ({
    id: v.id,
    title: v.title,
    slug: effectiveSlug,
    category: v.category,
    summary: v.summary,
    description: v.description,
    features: v.features,
    technologies: techDraft.trim() ? [...new Set([...v.technologies, ...techDraft.split(/[,،]/).map((t) => t.trim()).filter(Boolean)])] : v.technologies,
    live_url: v.liveUrl,
    cover_media_id: v.coverId && v.images.some((i) => i.media.id === v.coverId) ? v.coverId : null,
    images: v.images.map((i) => ({ media_id: i.media.id, caption: i.caption, device: i.device })),
  });

  const doSave = async (): Promise<string | null> => {
    setFormError(null);
    const res = await saveProject(payload());
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      setFormError(res.error);
      toast(res.error, "error");
      return null;
    }
    setErrors({});
    const id = res.data?.id ?? v.id;
    const next = { ...v, id: id ?? null, slug: effectiveSlug, technologies: payload().technologies };
    setV(next);
    setTechDraft("");
    setSlugTouched(true);
    setSaved(serialise(next));
    toast(res.message ?? "تم الحفظ");
    return id ?? null;
  };

  const onSave = () =>
    startSaving(async () => {
      const wasNew = !v.id;
      const id = await doSave();
      if (id && wasNew) {
        dirtyRef.current = false;
        router.replace(`/admin/projects/${id}`);
      }
    });

  const onToggleStatus = () =>
    startToggling(async () => {
      if (!v.id || !status) return;
      if (status === "draft") {
        if (dirty) {
          const id = await doSave();
          if (!id) return;
        }
        if (v.images.length === 0) {
          const ok = await confirm({
            title: "نشر مشروع بدون صور؟",
            description: "لم تُضف أي لقطة شاشة لهذا المشروع بعد. سيظهر في الموقع بدون صور.",
            confirmLabel: "نشر على أي حال",
            tone: "default",
          });
          if (!ok) return;
        }
      }
      const res = await setProjectStatus(v.id, status === "published" ? "draft" : "published");
      if (!res.ok) toast(res.error, "error");
      else toast(res.message ?? "تم");
    });

  const onDelete = async () => {
    if (!v.id) return;
    const ok = await confirm({
      title: `حذف المشروع «${v.title || "بدون عنوان"}»؟`,
      description: "سيُحذف المشروع وروابط صوره نهائياً. تبقى الصور في مكتبة الوسائط.",
      confirmLabel: "حذف المشروع",
    });
    if (!ok) return;
    startSaving(async () => {
      const res = await deleteProject(v.id as string);
      if (!res.ok) {
        toast(res.error, "error");
        return;
      }
      dirtyRef.current = false;
      toast(res.message ?? "تم الحذف");
      router.replace("/admin/projects");
    });
  };

  const busy = saving || toggling;

  return (
    <div className="space-y-6 pb-24">
      {/* Sticky action bar */}
      <div className="sticky top-14 z-10 -mx-4 flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-8 lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/admin/projects" className="text-[13px] text-muted hover:text-ink">
            المشاريع
          </Link>
          <span className="text-muted">/</span>
          <span className="truncate text-[14px] font-semibold">{v.title || "مشروع جديد"}</span>
          {status ? <Badge tone={status === "published" ? "success" : "neutral"}>{status === "published" ? "منشور" : "مسودة"}</Badge> : null}
          {dirty ? <Badge tone="warning">تغييرات غير محفوظة</Badge> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {v.id ? (
            <a href={`/admin/projects/${v.id}/preview`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
              <Eye className="size-4" aria-hidden />
              معاينة
            </a>
          ) : null}
          {v.id && status ? (
            <button type="button" onClick={onToggleStatus} disabled={busy} className={buttonClass(status === "published" ? "secondary" : "dark", "sm")}>
              {toggling ? <Spinner /> : status === "published" ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              {status === "published" ? "إلغاء النشر" : dirty ? "حفظ ونشر" : "نشر"}
            </button>
          ) : null}
          <button type="button" onClick={onSave} disabled={busy} className={buttonClass("primary", "sm")}>
            {saving ? <Spinner /> : <Save className="size-4" aria-hidden />}
            {v.id ? "حفظ التغييرات" : "إنشاء المشروع"}
          </button>
        </div>
      </div>

      {formError ? <Alert tone="error">{formError}</Alert> : null}
      {v.id && status === "published" && dirty ? (
        <Alert tone="info">هذا المشروع منشور؛ ستظهر التعديلات للزوار مباشرة بعد الحفظ.</Alert>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="المعلومات الأساسية" />
          <div className="space-y-4 p-4 sm:p-5">
            <Field label="عنوان المشروع" htmlFor="title" required error={errors.title}>
              <input id="title" value={v.title} onChange={(e) => set("title", e.target.value)} maxLength={160} className={inputClass} aria-invalid={Boolean(errors.title)} />
            </Field>
            <Field
              label="المعرّف في الرابط (slug)"
              htmlFor="slug"
              required
              error={slugError}
              hint={
                <>
                  أحرف إنجليزية صغيرة وأرقام وشرطات. {isLatinText(v.title) ? "يُقترح تلقائياً من العنوان." : "العنوان عربي، لذا اكتب المعرّف يدوياً."}
                  {effectiveSlug ? (
                    <span className="ltr mt-0.5 block text-left text-[12px]">/projects/{effectiveSlug}</span>
                  ) : null}
                </>
              }
            >
              <input
                id="slug"
                dir="ltr"
                value={effectiveSlug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value.toLowerCase().replace(/\s+/g, "-"));
                }}
                placeholder="coffee-shop-website"
                maxLength={80}
                className={cn(inputClass, "text-left")}
                aria-invalid={Boolean(slugError)}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="التصنيف" htmlFor="category" error={errors.category}>
                <select id="category" value={v.category} onChange={(e) => set("category", e.target.value as ProjectCategory)} className={inputClass}>
                  {PROJECT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="رابط الموقع المباشر" htmlFor="live_url" error={errors.live_url} hint="اختياري. يبدأ بـ https://">
                <input
                  id="live_url"
                  type="url"
                  dir="ltr"
                  value={v.liveUrl}
                  onChange={(e) => set("liveUrl", e.target.value)}
                  placeholder="https://example.com"
                  className={cn(inputClass, "text-left")}
                  aria-invalid={Boolean(errors.live_url)}
                />
              </Field>
            </div>
            <Field label="وصف مختصر (يظهر في البطاقة)" htmlFor="summary" error={errors.summary} hint={`${v.summary.length}/400`}>
              <textarea id="summary" rows={2} maxLength={400} value={v.summary} onChange={(e) => set("summary", e.target.value)} className={inputClass} />
            </Field>
            <Field label="الوصف الكامل" htmlFor="description" error={errors.description} hint="يظهر في صفحة تفاصيل المشروع. افصل الفقرات بسطر فارغ.">
              <textarea id="description" rows={7} maxLength={8000} value={v.description} onChange={(e) => set("description", e.target.value)} className={inputClass} />
            </Field>
            <Field label="التقنيات المستخدمة" htmlFor="tech" error={errors.technologies} hint="اكتب التقنية ثم اضغط Enter أو فاصلة.">
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-white p-1.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                {v.technologies.map((t) => (
                  <span key={t} className="ltr inline-flex items-center gap-1 rounded-md bg-paper-2 px-2 py-1 text-[12.5px]">
                    {t}
                    <button
                      type="button"
                      onClick={() => set("technologies", v.technologies.filter((x) => x !== t))}
                      className="text-muted hover:text-red-700"
                      aria-label={`إزالة ${t}`}
                    >
                      <X className="size-3.5" />
                    </button>
                  </span>
                ))}
                <input
                  id="tech"
                  value={techDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/[,،]/.test(val)) addTech(val);
                    else setTechDraft(val);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTech(techDraft);
                    } else if (e.key === "Backspace" && !techDraft && v.technologies.length > 0) {
                      set("technologies", v.technologies.slice(0, -1));
                    }
                  }}
                  onBlur={() => addTech(techDraft)}
                  placeholder={v.technologies.length ? "" : "Next.js, Tailwind CSS, Supabase"}
                  className="min-w-32 flex-1 bg-transparent px-1.5 py-1 text-sm outline-none"
                  dir="auto"
                />
              </div>
            </Field>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="الميزات"
            description="ما الذي يقدمه المشروع لصاحبه وعملائه."
            actions={
              <button
                type="button"
                className={buttonClass("secondary", "sm")}
                onClick={() => set("features", [...v.features, { title: "", description: "" }])}
                disabled={v.features.length >= 40}
              >
                <Plus className="size-4" aria-hidden />
                إضافة ميزة
              </button>
            }
          />
          <div className="space-y-3 p-4 sm:p-5">
            {v.features.length === 0 ? <p className="py-4 text-center text-sm text-muted">لم تُضف ميزات بعد.</p> : null}
            {v.features.map((f, i) => (
              <div key={i} className="rounded-lg border border-line bg-paper/50 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-medium text-muted">ميزة {i + 1}</span>
                  <div className="flex gap-1">
                    <button type="button" className={buttonClass("ghost", "sm", "px-1.5")} disabled={i === 0} onClick={() => set("features", move(v.features, i, i - 1))} aria-label="للأعلى">
                      <ArrowUp className="size-4" />
                    </button>
                    <button
                      type="button"
                      className={buttonClass("ghost", "sm", "px-1.5")}
                      disabled={i === v.features.length - 1}
                      onClick={() => set("features", move(v.features, i, i + 1))}
                      aria-label="للأسفل"
                    >
                      <ArrowDown className="size-4" />
                    </button>
                    <button
                      type="button"
                      className={buttonClass("ghost", "sm", "px-1.5 text-red-700")}
                      onClick={() => set("features", v.features.filter((_, j) => j !== i))}
                      aria-label="حذف الميزة"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
                <input
                  value={f.title}
                  onChange={(e) => set("features", v.features.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                  placeholder="عنوان الميزة"
                  maxLength={160}
                  className={inputClass}
                  aria-label={`عنوان الميزة ${i + 1}`}
                />
                <textarea
                  value={f.description}
                  onChange={(e) => set("features", v.features.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))}
                  placeholder="وصف قصير"
                  rows={2}
                  maxLength={1000}
                  className={cn(inputClass, "mt-2")}
                  aria-label={`وصف الميزة ${i + 1}`}
                />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="لقطات الشاشة"
          description="اسحب الصور لإعادة ترتيبها، أو استخدم الأسهم. النجمة تحدد صورة الغلاف."
          actions={
            <button type="button" className={buttonClass("secondary", "sm")} onClick={() => setPickerOpen(true)}>
              <Library className="size-4" aria-hidden />
              اختيار من المكتبة
            </button>
          }
        />
        <div className="space-y-4 p-4 sm:p-5">
          {errors.images ? <Alert tone="error">{errors.images}</Alert> : null}
          <Dropzone
            accept={CLIENT_LIMITS.images.accept}
            onFiles={uploads.addFiles}
            title="ارفع لقطات الشاشة (يمكن اختيار عدة صور معاً)"
            hint={`JPG أو PNG أو WebP أو AVIF أو GIF — حتى ${CLIENT_LIMITS.images.maxMB} MB للصورة`}
            compact
          />
          <UploadList items={uploads.items} onCancel={uploads.cancel} onClear={uploads.clearFinished} />

          {v.images.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-line py-8 text-center text-sm text-muted">
              <ImagePlus className="mb-2 size-6" aria-hidden />
              لا توجد صور لهذا المشروع بعد.
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {v.images.map((img, i) => {
                const isCover = v.coverId === img.media.id;
                return (
                  <li
                    key={img.media.id}
                    draggable
                    onDragStart={(e) => {
                      setDragIndex(i);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", String(i));
                    }}
                    onDragOver={(e) => {
                      if (dragIndex === null) return;
                      e.preventDefault();
                      setOverIndex(i);
                    }}
                    onDragLeave={() => setOverIndex((o) => (o === i ? null : o))}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragIndex !== null) set("images", move(v.images, dragIndex, i));
                      setDragIndex(null);
                      setOverIndex(null);
                    }}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setOverIndex(null);
                    }}
                    className={cn(
                      "overflow-hidden rounded-xl border bg-white transition",
                      isCover ? "border-accent" : "border-line",
                      dragIndex === i && "opacity-50",
                      overIndex === i && dragIndex !== i && "ring-2 ring-accent",
                    )}
                  >
                    <div className="relative">
                      <MediaThumb media={img.media} className="aspect-[16/10] w-full" />
                      <span className="absolute start-2 top-2 flex cursor-grab items-center gap-1 rounded-md bg-white/90 px-1.5 py-0.5 text-[12px] font-medium shadow-sm active:cursor-grabbing">
                        <GripVertical className="size-3.5" aria-hidden />
                        {i + 1}
                      </span>
                      {isCover ? (
                        <span className="absolute end-2 top-2 rounded-md bg-accent px-1.5 py-0.5 text-[12px] font-medium text-accent-ink">الغلاف</span>
                      ) : null}
                    </div>
                    <div className="space-y-2 p-3">
                      <input
                        value={img.caption}
                        onChange={(e) => set("images", v.images.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))}
                        placeholder="تعليق (اختياري)"
                        maxLength={300}
                        className={cn(inputClass, "py-1.5")}
                        aria-label={`تعليق الصورة ${i + 1}`}
                      />
                      <div className="flex items-center gap-1.5">
                        <select
                          value={img.device}
                          onChange={(e) => set("images", v.images.map((x, j) => (j === i ? { ...x, device: e.target.value as ImageDevice } : x)))}
                          className={cn(inputClass, "w-auto flex-1 py-1.5")}
                          aria-label={`نوع الشاشة للصورة ${i + 1}`}
                        >
                          {(Object.keys(DEVICE_LABELS) as ImageDevice[]).map((d) => (
                            <option key={d} value={d}>
                              {DEVICE_LABELS[d]}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className={buttonClass(isCover ? "primary" : "ghost", "sm", "px-1.5")}
                          onClick={() => set("coverId", img.media.id)}
                          aria-label="تعيين كغلاف"
                          aria-pressed={isCover}
                          title="تعيين كغلاف"
                        >
                          <Star className="size-4" />
                        </button>
                        <button type="button" className={buttonClass("ghost", "sm", "px-1.5")} disabled={i === 0} onClick={() => set("images", move(v.images, i, i - 1))} aria-label="تحريك للأمام">
                          <ArrowUp className="size-4" />
                        </button>
                        <button
                          type="button"
                          className={buttonClass("ghost", "sm", "px-1.5")}
                          disabled={i === v.images.length - 1}
                          onClick={() => set("images", move(v.images, i, i + 1))}
                          aria-label="تحريك للخلف"
                        >
                          <ArrowDown className="size-4" />
                        </button>
                        <button
                          type="button"
                          className={buttonClass("ghost", "sm", "px-1.5 text-red-700")}
                          onClick={() =>
                            setV((cur) => ({
                              ...cur,
                              images: cur.images.filter((_, j) => j !== i),
                              coverId: cur.coverId === img.media.id ? (cur.images.find((_, j) => j !== i)?.media.id ?? null) : cur.coverId,
                            }))
                          }
                          aria-label="إزالة من المشروع"
                          title="إزالة من المشروع (تبقى في المكتبة)"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>

      {v.id ? (
        <Card className="border-red-200">
          <CardHeader
            title="حذف المشروع"
            description="يحذف المشروع من الموقع ولوحة التحكم. تبقى صوره في مكتبة الوسائط."
            actions={
              <button type="button" className={buttonClass("danger", "sm")} onClick={onDelete} disabled={busy}>
                <Trash2 className="size-4" aria-hidden />
                حذف المشروع
              </button>
            }
          />
        </Card>
      ) : null}

      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={addImages}
        kind="image"
        multiple
        excludeIds={v.images.map((i) => i.media.id)}
        title="اختيار لقطات شاشة من المكتبة"
      />
    </div>
  );
}
