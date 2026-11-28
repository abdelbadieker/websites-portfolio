"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, ImagePlus, Library, Palette, Plus, Star, Trash2 } from "lucide-react";
import { discardConfigDraft, publishConfig, saveSettingsDraft } from "@/lib/actions/admin/config";
import { uploadFile, CLIENT_LIMITS } from "@/lib/upload-client";
import { publicMediaUrl } from "@/lib/media";
import { normalizeWhatsAppNumber, whatsappUrl } from "@/lib/whatsapp";
import type { SiteSettings, WhatsAppContact, WhatsAppMessages } from "@/lib/content/types";
import { ConfigToolbar } from "./ConfigToolbar";
import { MediaPicker } from "./MediaPicker";
import { useAdminUi } from "./Providers";
import { precheck } from "./uploads";
import { Alert, Card, CardHeader, Field, ProgressBar, buttonClass, inputClass } from "./ui";
import { HEX_RE, SUGGESTED_PALETTES, contrastRatio } from "./lib/color";
import { cn } from "./lib/format";

const WA_LABELS: Record<keyof WhatsAppMessages, { label: string; hint?: string }> = {
  floating: { label: "زر واتساب العائم" },
  hero: { label: "الواجهة الرئيسية" },
  projects: { label: "قسم الأعمال" },
  final: { label: "الدعوة الختامية" },
  contact: { label: "قسم التواصل" },
  services: { label: "بطاقات الخدمات", hint: "يُضاف اسم الخدمة تلقائياً في نهاية الرسالة." },
};

const SOCIAL_LABELS: Record<keyof SiteSettings["socials"], string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
  behance: "Behance",
  youtube: "YouTube",
};

function ImageUrlField({
  label,
  hint,
  value,
  onChange,
  error,
  disabled,
  preview = "logo",
}: {
  label: string;
  hint?: string;
  value: string | null;
  onChange: (url: string | null) => void;
  error?: string;
  disabled?: boolean;
  preview?: "logo" | "favicon";
}) {
  const { toast } = useAdminUi();
  const [progress, setProgress] = useState<number | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const onFile = async (file: File) => {
    setLocalError(null);
    const pre = precheck(file, "images");
    if (pre) {
      setLocalError(pre);
      return;
    }
    setProgress(0);
    try {
      const media = await uploadFile(file, { bucket: "images", folder: "site", alt: label, onProgress: (p) => setProgress(Math.min(p, 99)) });
      onChange(publicMediaUrl(media.bucket, media.path));
      toast("تم رفع الصورة. احفظ المسودة لاعتمادها.", "info");
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "فشل الرفع");
    } finally {
      setProgress(null);
    }
  };

  return (
    <Field label={label} error={error ?? localError} hint={hint}>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-3">
        <div
          className={cn(
            "grid shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-[repeating-conic-gradient(#f1efe9_0%_25%,#fff_0%_50%)] bg-[length:12px_12px]",
            preview === "favicon" ? "size-12" : "h-14 w-28",
          )}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- arbitrary uploaded logo
            <img src={value} alt="" className="max-h-full max-w-full object-contain p-1" />
          ) : (
            <span className="text-[11px] text-muted">لا يوجد</span>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          {progress !== null ? (
            <div className="space-y-1">
              <div className="flex justify-between text-[12px]">
                <span>جارٍ الرفع…</span>
                <span className="ltr tabular-nums">{progress}%</span>
              </div>
              <ProgressBar value={progress} />
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button type="button" className={buttonClass("secondary", "sm")} onClick={() => input.current?.click()} disabled={disabled}>
                <ImagePlus className="size-4" aria-hidden />
                رفع
              </button>
              <button type="button" className={buttonClass("secondary", "sm")} onClick={() => setPickerOpen(true)} disabled={disabled}>
                <Library className="size-4" aria-hidden />
                من المكتبة
              </button>
              {value ? (
                <button type="button" className={buttonClass("ghost", "sm", "text-red-700")} onClick={() => onChange(null)} disabled={disabled}>
                  إزالة
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept={CLIENT_LIMITS.images.accept}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void onFile(f);
        }}
      />
      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(items) => items[0] && onChange(publicMediaUrl(items[0].bucket, items[0].path))}
        kind="image"
        defaultFolder="site"
        title={`اختيار ${label}`}
      />
    </Field>
  );
}

function ColorField({
  id,
  label,
  value,
  onChange,
  error,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  const valid = HEX_RE.test(value);
  return (
    <Field label={label} htmlFor={id} error={error ?? (valid ? undefined : "صيغة اللون: ‎#RRGGBB")}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={valid ? value.toLowerCase() : "#000000"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-line bg-white p-1 disabled:cursor-not-allowed"
          aria-label={`${label} (منتقي الألوان)`}
          disabled={disabled}
        />
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value.trim())}
          maxLength={7}
          dir="ltr"
          className={cn(inputClass, "text-left font-mono uppercase")}
          aria-invalid={!valid}
          disabled={disabled}
        />
      </div>
    </Field>
  );
}

export function SettingsForm({
  draft,
  published,
  readOnly,
}: {
  draft: SiteSettings;
  published: SiteSettings;
  readOnly: boolean;
}) {
  const { toast, confirm } = useAdminUi();
  const [s, setS] = useState<SiteSettings>(draft);
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(draft));
  const [publishedJson, setPublishedJson] = useState(() => JSON.stringify(published));
  const [pending, setPending] = useState<"save" | "publish" | "discard" | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const json = useMemo(() => JSON.stringify(s), [s]);
  const localDirty = json !== savedJson;
  const draftDiffers = savedJson !== publishedJson;
  const dirtyRef = useRef(localDirty);
  useEffect(() => {
    dirtyRef.current = localDirty;
  }, [localDirty]);
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setS((cur) => ({ ...cur, [k]: v }));
  // WhatsApp lines (first row = primary number)
  const contacts = s.whatsappContacts;
  const setContact = (i: number, patch: Partial<WhatsAppContact>) =>
    set("whatsappContacts", contacts.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const addContact = () => set("whatsappContacts", [...contacts, { label: "", number: "" }]);
  const removeContact = (i: number) => set("whatsappContacts", contacts.filter((_, j) => j !== i));
  const moveContact = (i: number, to: number) => {
    if (to < 0 || to >= contacts.length) return;
    const next = [...contacts];
    const [row] = next.splice(i, 1);
    next.splice(to, 0, row);
    set("whatsappContacts", next);
  };
  const validContacts = contacts.filter((c) => normalizeWhatsAppNumber(c.number)).length;
  const contrast = contrastRatio(s.colors.primary, "#FFFFFF");
  const inkOnPaper = contrastRatio(s.colors.ink, s.colors.paper);

  /** Saves the draft; returns the server-normalised JSON (or null on failure). */
  const save = async (): Promise<string | null> => {
    setFormError(null);
    const res = await saveSettingsDraft(s);
    if (!res.ok || !res.data) {
      const msg = res.ok ? "تعذر الحفظ" : res.error;
      setErrors(res.ok ? {} : (res.fieldErrors ?? {}));
      setFormError(msg);
      toast(msg, "error");
      return null;
    }
    const savedNow = JSON.stringify(res.data.settings);
    setErrors({});
    setS(res.data.settings);
    setSavedJson(savedNow);
    return savedNow;
  };

  const onSave = async () => {
    setPending("save");
    try {
      if (await save()) toast("تم حفظ مسودة الإعدادات. لن تظهر للزوار قبل النشر.");
    } finally {
      setPending(null);
    }
  };

  const onPublish = async () => {
    const ok = await confirm({
      title: "نشر الإعدادات؟",
      description: "ستُطبق الألوان والشعار وأرقام التواصل الجديدة على الموقع فوراً.",
      confirmLabel: "نشر الآن",
      tone: "default",
    });
    if (!ok) return;
    setPending("publish");
    try {
      // Publish exactly what the server saved (not a stale render snapshot).
      let publishedNow = savedJson;
      if (localDirty) {
        const savedNow = await save();
        if (!savedNow) return;
        publishedNow = savedNow;
      }
      const res = await publishConfig("settings");
      if (!res.ok) {
        setFormError(res.error);
        toast(res.error, "error");
        return;
      }
      setPublishedJson(publishedNow);
      setSavedJson(publishedNow);
      toast(res.message ?? "تم النشر");
    } finally {
      setPending(null);
    }
  };

  const onDiscard = async () => {
    const ok = await confirm({
      title: "تجاهل التغييرات غير المنشورة؟",
      description: "ستعود الإعدادات إلى النسخة المنشورة حالياً.",
      confirmLabel: "تجاهل التغييرات",
    });
    if (!ok) return;
    setPending("discard");
    try {
      const res = await discardConfigDraft("settings");
      if (!res.ok || !res.data) {
        toast(res.ok ? "تعذر التنفيذ" : res.error, "error");
        return;
      }
      const v = res.data.value as SiteSettings;
      setS(v);
      setSavedJson(JSON.stringify(v));
      setPublishedJson(JSON.stringify(v));
      setErrors({});
      toast(res.message ?? "تم");
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <ConfigToolbar
        title="الإعدادات"
        localDirty={localDirty}
        draftDiffers={draftDiffers}
        pending={pending}
        readOnly={readOnly}
        onSave={onSave}
        onPublish={onPublish}
        onDiscard={onDiscard}
      />
      {readOnly ? (
        <Alert tone="info" title="عرض فقط">
          دورك (محرر) يسمح بالاطلاع على الإعدادات دون تعديلها. يمكن للمالك أو المسؤول تعديلها.
        </Alert>
      ) : null}
      {formError ? <Alert tone="error">{formError}</Alert> : null}

      <fieldset disabled={readOnly || pending !== null} className="min-w-0 space-y-6">
        <Card>
          <CardHeader title="العلامة التجارية" />
          <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
            <Field label="اسم العلامة" htmlFor="brandName" required error={errors.brandName}>
              <input id="brandName" value={s.brandName} onChange={(e) => set("brandName", e.target.value)} maxLength={80} className={inputClass} />
            </Field>
            <Field label="الشعار النصي (Tagline)" htmlFor="brandTagline" error={errors.brandTagline}>
              <input id="brandTagline" value={s.brandTagline} onChange={(e) => set("brandTagline", e.target.value)} maxLength={160} className={inputClass} />
            </Field>
            <ImageUrlField
              label="الشعار (Logo)"
              hint="PNG أو SVG مُصدّر كـ PNG بخلفية شفافة، ارتفاع 128px على الأقل."
              value={s.logoUrl}
              onChange={(v) => set("logoUrl", v)}
              error={errors.logoUrl}
              disabled={readOnly}
            />
            <ImageUrlField
              label="أيقونة المتصفح (Favicon)"
              hint="مربعة: ICO أو PNG بمقاس 512×512."
              value={s.faviconUrl}
              onChange={(v) => set("faviconUrl", v)}
              error={errors.faviconUrl}
              disabled={readOnly}
              preview="favicon"
            />
          </div>
        </Card>

        <Card>
          <div id="whatsapp" className="scroll-mt-24" />
          <CardHeader
            title="واتساب"
            description="أضف رقماً واحداً أو أكثر. الرقم الأول هو الرئيسي؛ وعند وجود أكثر من رقم يختار الزائر الرقم الذي يناسبه عند الضغط على أي زر واتساب."
          />
          <div className="space-y-4 p-4 sm:p-5">
            <ol className="space-y-3">
              {contacts.map((c, i) => {
                const n = normalizeWhatsAppNumber(c.number);
                const test = whatsappUrl(c.number, s.whatsappMessages.floating);
                const numErr = errors[`whatsappContacts.${i}.number`];
                const labelErr = errors[`whatsappContacts.${i}.label`];
                return (
                  <li key={i} className="rounded-xl border border-line bg-white p-3 sm:p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[13px] font-medium">
                        <span className="grid size-6 place-items-center rounded-full bg-paper-2 text-[12px] ltr">{i + 1}</span>
                        {i === 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[12px] text-accent">
                            <Star className="size-3" aria-hidden /> الرقم الرئيسي
                          </span>
                        ) : (
                          <span className="text-muted">رقم إضافي</span>
                        )}
                      </span>
                      {!readOnly ? (
                        <span className="flex items-center gap-1">
                          {i > 0 ? (
                            <button type="button" className={buttonClass("ghost", "sm")} onClick={() => moveContact(i, 0)} title="اجعله الرقم الرئيسي">
                              <Star className="size-4" aria-hidden />
                              <span className="sr-only">اجعله الرقم الرئيسي</span>
                            </button>
                          ) : null}
                          <button type="button" className={buttonClass("ghost", "sm")} onClick={() => moveContact(i, i - 1)} disabled={i === 0} aria-label="تحريك للأعلى">
                            <ArrowUp className="size-4" aria-hidden />
                          </button>
                          <button
                            type="button"
                            className={buttonClass("ghost", "sm")}
                            onClick={() => moveContact(i, i + 1)}
                            disabled={i === contacts.length - 1}
                            aria-label="تحريك للأسفل"
                          >
                            <ArrowDown className="size-4" aria-hidden />
                          </button>
                          <button type="button" className={buttonClass("ghost", "sm")} onClick={() => removeContact(i)} aria-label="حذف الرقم">
                            <Trash2 className="size-4 text-red-700" aria-hidden />
                          </button>
                        </span>
                      ) : null}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-[1fr_1.2fr]">
                      <Field label="الاسم الظاهر (اختياري)" htmlFor={`wa-label-${i}`} error={labelErr} hint="مثال: المبيعات، الدعم، أو اسم الشخص">
                        <input
                          id={`wa-label-${i}`}
                          value={c.label}
                          onChange={(e) => setContact(i, { label: e.target.value })}
                          maxLength={40}
                          disabled={readOnly}
                          className={inputClass}
                        />
                      </Field>
                      <Field label="رقم واتساب" htmlFor={`wa-number-${i}`} error={numErr} hint="مثل 0555123456 أو ‎+213 555 12 34 56">
                        <input
                          id={`wa-number-${i}`}
                          value={c.number}
                          onChange={(e) => setContact(i, { number: e.target.value })}
                          inputMode="tel"
                          dir="ltr"
                          disabled={readOnly}
                          className={cn(inputClass, "text-left")}
                          placeholder="213555123456"
                        />
                      </Field>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px]">
                      {c.number.trim() ? (
                        n ? (
                          <>
                            <span className="text-muted">الرابط:</span>
                            <span className="ltr font-medium">wa.me/{n}</span>
                            {test ? (
                              <a href={test} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
                                <ExternalLink className="size-4" aria-hidden />
                                اختبار الرابط
                              </a>
                            ) : null}
                          </>
                        ) : (
                          <span className="text-red-700">الرقم غير صالح بعد — تحقق من عدد الأرقام.</span>
                        )
                      ) : (
                        <span className="text-muted">اكتب الرقم لتفعيل هذا الخط.</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
            {errors.whatsappContacts ? <p className="text-[13px] text-red-700">{errors.whatsappContacts}</p> : null}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-paper-2 px-3 py-2.5 text-[13px]">
              {validContacts === 0 ? (
                <span className="text-amber-800">لم يتم ضبط رقم واتساب بعد؛ أزرار واتساب في الموقع تنقل الزائر إلى نموذج التواصل.</span>
              ) : (
                <span className="text-muted">
                  {validContacts === 1 ? "رقم واحد مفعّل — الأزرار تفتح المحادثة مباشرة." : `${validContacts} أرقام مفعّلة — يختار الزائر الرقم عند الضغط على زر واتساب.`}
                </span>
              )}
              {!readOnly && contacts.length < 10 ? (
                <button type="button" className={buttonClass("secondary", "sm")} onClick={addContact}>
                  <Plus className="size-4" aria-hidden />
                  إضافة رقم
                </button>
              ) : null}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {(Object.keys(WA_LABELS) as (keyof WhatsAppMessages)[]).map((k) => (
                <Field key={k} label={`رسالة: ${WA_LABELS[k].label}`} htmlFor={`wa-${k}`} hint={WA_LABELS[k].hint} error={errors[`whatsappMessages.${k}`]}>
                  <textarea
                    id={`wa-${k}`}
                    rows={2}
                    value={s.whatsappMessages[k]}
                    onChange={(e) => set("whatsappMessages", { ...s.whatsappMessages, [k]: e.target.value })}
                    maxLength={500}
                    className={inputClass}
                  />
                </Field>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="معلومات التواصل والروابط" />
          <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
            <Field label="البريد الإلكتروني" htmlFor="email" error={errors.email}>
              <input id="email" type="email" dir="ltr" value={s.email} onChange={(e) => set("email", e.target.value)} className={cn(inputClass, "text-left")} />
            </Field>
            <Field label="رقم الهاتف" htmlFor="phone" error={errors.phone}>
              <input id="phone" type="tel" dir="ltr" value={s.phone} onChange={(e) => set("phone", e.target.value)} maxLength={30} className={cn(inputClass, "text-left")} />
            </Field>
            <Field label="الموقع / المدينة" htmlFor="location" error={errors.location}>
              <input id="location" value={s.location} onChange={(e) => set("location", e.target.value)} maxLength={160} className={inputClass} />
            </Field>
            <Field label="رابط معرض الأعمال" htmlFor="portfolioUrl" error={errors.portfolioUrl} hint="اختياري، مثل Behance أو Dribbble.">
              <input
                id="portfolioUrl"
                type="url"
                dir="ltr"
                value={s.portfolioUrl}
                onChange={(e) => set("portfolioUrl", e.target.value)}
                placeholder="https://"
                className={cn(inputClass, "text-left")}
              />
            </Field>
            {(Object.keys(SOCIAL_LABELS) as (keyof SiteSettings["socials"])[]).map((k) => (
              <Field key={k} label={SOCIAL_LABELS[k]} htmlFor={`social-${k}`} error={errors[`socials.${k}`]}>
                <input
                  id={`social-${k}`}
                  type="url"
                  dir="ltr"
                  value={s.socials[k]}
                  onChange={(e) => set("socials", { ...s.socials, [k]: e.target.value })}
                  placeholder={`https://${k}.com/…`}
                  className={cn(inputClass, "text-left")}
                />
              </Field>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="الألوان" icon={Palette} description="تُطبق على أزرار الموقع وخلفياته ونصوصه دون الحاجة لإعادة البناء." />
          <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-[1fr_1fr]">
            <div className="space-y-4">
              <ColorField id="c-primary" label="اللون الأساسي (الأزرار والتمييز)" value={s.colors.primary} onChange={(v) => set("colors", { ...s.colors, primary: v })} error={errors["colors.primary"]} disabled={readOnly} />
              <ColorField id="c-ink" label="لون النص والخلفيات الداكنة" value={s.colors.ink} onChange={(v) => set("colors", { ...s.colors, ink: v })} error={errors["colors.ink"]} disabled={readOnly} />
              <ColorField id="c-paper" label="لون الخلفية الفاتحة" value={s.colors.paper} onChange={(v) => set("colors", { ...s.colors, paper: v })} error={errors["colors.paper"]} disabled={readOnly} />
              <div>
                <p className="mb-2 text-[13px] font-medium">لوحات مقترحة</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {SUGGESTED_PALETTES.map((p) => {
                    const active = p.primary === s.colors.primary && p.ink === s.colors.ink && p.paper === s.colors.paper;
                    return (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => set("colors", { primary: p.primary, ink: p.ink, paper: p.paper })}
                        className={cn("rounded-lg border p-2 text-start transition", active ? "border-accent ring-2 ring-accent/40" : "border-line hover:border-ink/30")}
                        aria-pressed={active}
                      >
                        <span className="flex h-6 overflow-hidden rounded-md border border-line">
                          <span className="flex-1" style={{ background: p.paper }} />
                          <span className="flex-1" style={{ background: p.primary }} />
                          <span className="flex-1" style={{ background: p.ink }} />
                        </span>
                        <span className="mt-1.5 block truncate text-[12px]">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-[13px] font-medium">معاينة مصغرة</p>
              <div
                className="overflow-hidden rounded-xl border border-line"
                style={{ background: HEX_RE.test(s.colors.paper) ? s.colors.paper : undefined, color: HEX_RE.test(s.colors.ink) ? s.colors.ink : undefined }}
              >
                <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid rgba(0,0,0,.08)" }}>
                  <span className="font-display text-sm font-semibold">{s.brandName || "اسم العلامة"}</span>
                  <span className="rounded-full px-3 py-1 text-[11px] font-medium text-white" style={{ background: s.colors.primary }}>
                    ابدأ مشروعك
                  </span>
                </div>
                <div className="px-4 py-5">
                  <p className="text-[11px] font-medium" style={{ color: s.colors.primary }}>
                    حضور رقمي متكامل
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold leading-7">نحو حضور رقمي يليق بنشاطك</p>
                  <p className="mt-1 text-[12px] opacity-70">نص توضيحي قصير يظهر تحت العنوان.</p>
                  <div className="mt-3 flex gap-2">
                    <span className="rounded-full px-3 py-1.5 text-[12px] font-medium text-white" style={{ background: s.colors.primary }}>
                      زر أساسي
                    </span>
                    <span className="rounded-full px-3 py-1.5 text-[12px] font-medium" style={{ background: s.colors.ink, color: s.colors.paper }}>
                      زر داكن
                    </span>
                  </div>
                </div>
              </div>
              {contrast !== null && contrast < 3 ? (
                <Alert tone="warning" title="تباين ضعيف">
                  تباين اللون الأساسي مع النص الأبيض <span className="ltr">{contrast.toFixed(2)}:1</span> فقط. قد يصعب قراءة نصوص
                  الأزرار؛ اختر لوناً أغمق (3:1 على الأقل).
                </Alert>
              ) : contrast !== null ? (
                <p className="text-[12.5px] text-muted">
                  تباين اللون الأساسي مع النص الأبيض: <span className="ltr">{contrast.toFixed(2)}:1</span>
                </p>
              ) : null}
              {inkOnPaper !== null && inkOnPaper < 4.5 ? (
                <Alert tone="warning">
                  تباين لون النص مع الخلفية منخفض (<span className="ltr">{inkOnPaper.toFixed(2)}:1</span>). يُنصح بـ 4.5:1 على الأقل لسهولة القراءة.
                </Alert>
              ) : null}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="التذييل وتحسين محركات البحث" />
          <div className="space-y-4 p-4 sm:p-5">
            <Field label="نص التذييل" htmlFor="footerText" error={errors.footerText} hint="يظهر بجانب حقوق النشر أسفل الموقع.">
              <input id="footerText" value={s.footerText} onChange={(e) => set("footerText", e.target.value)} maxLength={300} className={inputClass} />
            </Field>
            <p className="text-[13px] text-muted">
              عنوان الموقع ووصفه وكلماته المفتاحية لمحركات البحث موجودة في{" "}
              <Link href="/admin/content?section=seo" className="font-medium text-ink underline underline-offset-2">
                محتوى الموقع ← تحسين محركات البحث
              </Link>
              .
            </p>
          </div>
        </Card>
      </fieldset>
    </div>
  );
}
