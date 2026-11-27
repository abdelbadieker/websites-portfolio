import { z } from "zod";

// Options shown in the public inquiry form (labels are Arabic, values stable).
export const BUSINESS_CATEGORY_OPTIONS = [
  { value: "restaurant", label: "مطعم أو مقهى" },
  { value: "ecommerce", label: "متجر / بيع عبر الإنترنت" },
  { value: "services", label: "خدمات مهنية" },
  { value: "real-estate", label: "عقارات" },
  { value: "beauty", label: "تجميل وعناية" },
  { value: "health", label: "صحة وعيادات" },
  { value: "education", label: "تعليم وتدريب" },
  { value: "other", label: "نشاط آخر" },
] as const;

export const SERVICE_OPTIONS = [
  { value: "full", label: "حضور رقمي متكامل (هوية + نطاق + موقع)" },
  { value: "website", label: "تصميم وتطوير موقع إلكتروني" },
  { value: "ecommerce", label: "متجر إلكتروني" },
  { value: "identity", label: "هوية بصرية وشعار" },
  { value: "domain", label: "تسجيل اسم نطاق وربطه" },
  { value: "other", label: "أخرى / لست متأكداً" },
] as const;

export const labelFor = (options: readonly { value: string; label: string }[], value: string | null) =>
  options.find((o) => o.value === value)?.label ?? value ?? "—";

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

export const inquirySchema = z.object({
  name: z.string().trim().min(2, "يرجى كتابة الاسم").max(120),
  business_name: optional(160),
  phone: z
    .string()
    .trim()
    .min(6, "يرجى كتابة رقم هاتف صحيح")
    .max(30)
    .regex(/^\+?[\d\s\-()]{6,30}$/, "يرجى كتابة رقم هاتف صحيح"),
  email: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || z.email().safeParse(v).success, "البريد الإلكتروني غير صحيح"),
  business_category: z
    .enum(BUSINESS_CATEGORY_OPTIONS.map((o) => o.value) as [string, ...string[]])
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  requested_service: z
    .enum(SERVICE_OPTIONS.map((o) => o.value) as [string, ...string[]])
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  message: optional(2000),
  ref: optional(100),
  utm_source: optional(100),
  utm_medium: optional(100),
  utm_campaign: optional(100),
});

export type InquiryInput = z.infer<typeof inquirySchema>;
