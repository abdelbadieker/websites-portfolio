// Arabic labels used across the admin UI (client-safe, importable from server code too).
import type { SiteContent } from "@/lib/content/types";
import type { LeadStatus, MediaFolder } from "@/lib/types";

export type Role = "owner" | "admin" | "editor";

export const ROLE_LABELS: Record<Role, string> = { owner: "المالك", admin: "مسؤول", editor: "محرر" };

export const MEDIA_FOLDER_LABELS: Record<MediaFolder, string> = {
  general: "عام",
  projects: "المشاريع",
  branding: "الهوية",
  site: "الموقع (شعار وأيقونة)",
  video: "الفيديو",
  thumbnails: "صور الغلاف",
};

export const LEAD_STATUS_TONES: Record<LeadStatus, "info" | "accent" | "warning" | "neutral" | "success" | "danger"> = {
  new: "info",
  contacted: "neutral",
  interested: "accent",
  negotiation: "warning",
  won: "success",
  lost: "danger",
};

export const CONTENT_SECTIONS: { key: keyof SiteContent; label: string; description: string }[] = [
  { key: "hero", label: "الواجهة الرئيسية", description: "أول ما يراه الزائر: العنوان والوصف وأزرار الدعوة." },
  { key: "projects", label: "قسم الأعمال", description: "عناوين قسم المشاريع والنصوص المصاحبة له." },
  { key: "services", label: "الخدمات", description: "بطاقات الخدمات ونقاط كل خدمة." },
  { key: "capabilities", label: "الإمكانيات", description: "مجموعات الميزات التي يمكن بناؤها لكل نشاط." },
  { key: "identity", label: "الهوية البصرية", description: "مراحل بناء الهوية حتى الإطلاق." },
  { key: "domain", label: "اسم النطاق", description: "أمثلة النطاقات وخطوات التسجيل والملكية." },
  { key: "customizer", label: "أداة التخصيص", description: "نماذج المواقع لكل نوع نشاط." },
  { key: "process", label: "مراحل العمل", description: "خطوات العمل وما يتم تسليمه في كل مرحلة." },
  { key: "video", label: "الفيديو التعريفي", description: "العنوان الاحتياطي والوسم الظاهر فوق الفيديو في الواجهة الرئيسية." },
  { key: "why", label: "لماذا نحن", description: "أسباب اختيارك." },
  { key: "about", label: "من نحن", description: "نبذة عن الفريق." },
  { key: "faq", label: "الأسئلة الشائعة", description: "الأسئلة والأجوبة." },
  { key: "finalCta", label: "الدعوة الختامية", description: "القسم الأخير قبل التواصل." },
  { key: "contact", label: "التواصل", description: "نصوص نموذج التواصل ورسالة النجاح." },
  { key: "footer", label: "التذييل", description: "النصوص أسفل الموقع." },
  { key: "seo", label: "تحسين محركات البحث (SEO)", description: "عنوان الموقع ووصفه وكلماته المفتاحية في نتائج البحث." },
];

/** Friendly names for content keys (fallback: the key itself). */
export const FIELD_LABELS: Record<string, string> = {
  eyebrow: "عنوان تمهيدي صغير",
  title: "العنوان",
  subtitle: "العنوان الفرعي",
  description: "الوصف",
  text: "النص",
  note: "ملاحظة",
  primaryCta: "زر الدعوة الرئيسي",
  secondaryCta: "الزر الثانوي",
  whatsappCta: "زر واتساب",
  highlights: "نقاط مميزة",
  experienceNote: "ملاحظة الخبرة",
  emptyText: "نص عند عدم وجود مشاريع",
  afterCtaTitle: "عنوان الدعوة بعد المشاريع",
  afterCtaText: "نص الدعوة بعد المشاريع",
  afterCtaButton: "زر الدعوة بعد المشاريع",
  items: "العناصر",
  points: "النقاط",
  groups: "المجموعات",
  features: "الميزات",
  what: "ما هي",
  benefit: "الفائدة",
  steps: "الخطوات",
  examples: "أمثلة",
  ownership: "الملكية",
  pricingNote: "ملاحظة الأسعار",
  disclaimer: "تنبيه",
  categories: "الفئات",
  label: "الاسم",
  sampleName: "اسم تجريبي",
  tagline: "الشعار النصي",
  sections: "الأقسام",
  deliverables: "المخرجات",
  placeholderTitle: "عنوان بديل (بدون فيديو)",
  placeholderText: "نص بديل (بدون فيديو)",
  q: "السؤال",
  a: "الجواب",
  button: "نص الزر",
  whatsappButton: "زر واتساب",
  formTitle: "عنوان النموذج",
  successTitle: "عنوان رسالة النجاح",
  successText: "نص رسالة النجاح",
  privacyNote: "ملاحظة الخصوصية",
  keywords: "الكلمات المفتاحية",
  id: "المعرّف",
};

/** Singular item names for repeatable lists. */
export const ITEM_LABELS: Record<string, string> = {
  items: "عنصر",
  points: "نقطة",
  groups: "مجموعة",
  features: "ميزة",
  steps: "خطوة",
  examples: "مثال",
  categories: "فئة",
  sections: "قسم",
  deliverables: "مُخرَج",
  highlights: "نقطة",
  keywords: "كلمة",
};
