"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitInquiry, type InquiryState } from "@/lib/actions/contact";
import { BUSINESS_CATEGORY_OPTIONS, SERVICE_OPTIONS } from "@/lib/leads";
import { cn } from "@/lib/utils";

const ATTR_KEYS = ["ref", "utm_source", "utm_medium", "utm_campaign"] as const;
const initial: InquiryState = { status: "idle" };

export function ContactForm({ copy }: { copy: { formTitle: string; successTitle: string; successText: string; privacyNote: string } }) {
  const [state, action, pending] = useActionState(submitInquiry, initial);
  const formRef = useRef<HTMLFormElement>(null);

  // Fill hidden anti-spam timestamp + attribution fields directly in the DOM.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const setField = (name: string, value: string) => {
      const el = form.elements.namedItem(name);
      if (el instanceof HTMLInputElement) el.value = value;
    };
    setField("started_at", String(Date.now()));
    // Attribution from outreach links (?ref=…&utm_source=…), remembered for the visit.
    try {
      const params = new URLSearchParams(window.location.search);
      const stored = JSON.parse(sessionStorage.getItem("attr") ?? "{}") as Record<string, string>;
      const next: Record<string, string> = { ...stored };
      for (const k of ATTR_KEYS) {
        const v = params.get(k);
        if (v) next[k] = v.slice(0, 100);
      }
      sessionStorage.setItem("attr", JSON.stringify(next));
      for (const k of ATTR_KEYS) setField(k, next[k] ?? "");
    } catch {
      /* storage unavailable — attribution is optional */
    }
  }, [state.status]);

  if (state.status === "success") {
    return (
      <div className="flex min-h-[26rem] flex-col items-center justify-center rounded-[1.75rem] border border-line bg-white p-8 text-center" role="status">
        <CheckCircle2 className="size-12 text-accent" strokeWidth={1.5} />
        <h3 className="mt-5 font-display text-2xl">{copy.successTitle}</h3>
        <p className="mt-3 max-w-sm leading-8 text-muted">{copy.successText}</p>
      </div>
    );
  }

  const err = state.fieldErrors ?? {};

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        // Submit without React's automatic form reset so inputs survive validation errors.
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="min-w-0 rounded-[1.75rem] border border-line bg-white p-6 sm:p-8" noValidate>
      <h3 className="font-display text-2xl">{copy.formTitle}</h3>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="الاسم الكامل" name="name" required error={err.name} autoComplete="name" />
        <Field label="اسم النشاط التجاري" name="business_name" error={err.business_name} autoComplete="organization" />
        <Field label="رقم الهاتف (واتساب)" name="phone" required error={err.phone} type="tel" autoComplete="tel" dir="ltr" placeholder="05 XX XX XX XX" />
        <Field label="البريد الإلكتروني (اختياري)" name="email" error={err.email} type="email" autoComplete="email" dir="ltr" />
        <Select label="نوع النشاط" name="business_category" options={BUSINESS_CATEGORY_OPTIONS} error={err.business_category} />
        <Select label="الخدمة المطلوبة" name="requested_service" options={SERVICE_OPTIONS} error={err.requested_service} />
        <label className="grid min-w-0 gap-1.5 sm:col-span-2">
          <span className="text-sm font-medium">حدّثنا عن مشروعك</span>
          <textarea
            name="message"
            rows={4}
            maxLength={2000}
            className="rounded-2xl border border-line bg-paper px-4 py-3 outline-none transition focus:border-ink focus:bg-white"
            placeholder="ما نشاطك؟ وما الذي تحتاجه؟"
          />
        </label>
      </div>

      {/* anti-spam + attribution (hidden) */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          لا تملأ هذا الحقل
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <input type="hidden" name="started_at" defaultValue="" />
      {ATTR_KEYS.map((k) => (
        <input key={k} type="hidden" name={k} defaultValue="" />
      ))}

      {state.status === "error" && state.message && (
        <p className="mt-5 rounded-xl bg-accent-soft px-4 py-3 text-sm text-ink" role="alert">
          {state.message}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-6 text-muted">{copy.privacyNote}</p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-7 font-medium text-paper transition hover:bg-ink-2 disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4 -scale-x-100" />}
          {pending ? "جارٍ الإرسال…" : "إرسال الطلب"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  error,
  required,
  ...rest
}: { label: string; name: string; error?: string; required?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-sm font-medium">
        {label}
        {required && <span className="text-accent"> *</span>}
      </span>
      <input
        name={name}
        required={required}
        aria-invalid={Boolean(error)}
        className={cn(
          "h-12 w-full min-w-0 rounded-2xl border bg-paper px-4 outline-none transition focus:border-ink focus:bg-white",
          error ? "border-accent" : "border-line",
        )}
        {...rest}
      />
      {error && <span className="text-xs text-accent">{error}</span>}
    </label>
  );
}

function Select({
  label,
  name,
  options,
  error,
}: {
  label: string;
  name: string;
  options: readonly { value: string; label: string }[];
  error?: string;
}) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <select
        name={name}
        defaultValue=""
        className={cn(
          "h-12 w-full min-w-0 rounded-2xl border bg-paper px-4 outline-none transition focus:border-ink focus:bg-white",
          error ? "border-accent" : "border-line",
        )}
      >
        <option value="">اختر…</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
