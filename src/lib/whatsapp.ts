// Single source of truth for WhatsApp links. Numbers and messages come from
// admin Settings (site_config.settings) — never hardcode them elsewhere.
import type { SiteSettings, WhatsAppMessages } from "@/lib/content/types";

/** Normalises Algerian/international input to wa.me digits (e.g. 0555… → 213555…). */
export function normalizeWhatsAppNumber(raw: string | null | undefined): string {
  let digits = (raw ?? "").replace(/[^\d]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 10 && digits.startsWith("0")) digits = `213${digits.slice(1)}`;
  return digits.length >= 8 && digits.length <= 15 ? digits : "";
}

export function whatsappUrl(number: string, message?: string): string | null {
  const n = normalizeWhatsAppNumber(number);
  if (!n) return null;
  const text = message?.trim();
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Human-friendly display, e.g. 213555123456 → +213 555 12 34 56. */
export function formatWhatsAppNumber(n: string): string {
  if (n.startsWith("213") && n.length === 12) {
    const r = n.slice(3);
    return `+213 ${r.slice(0, 3)} ${r.slice(3, 5)} ${r.slice(5, 7)} ${r.slice(7, 9)}`;
  }
  return `+${n}`;
}

export interface WhatsAppOption {
  label: string;
  number: string; // normalised digits
  display: string; // formatted for people
  href: string;
}

/** Valid, de-duplicated contacts in admin order (first = primary). */
export function whatsappContactsOf(settings: Pick<SiteSettings, "whatsappContacts">) {
  const seen = new Set<string>();
  const out: { label: string; number: string }[] = [];
  for (const c of settings.whatsappContacts ?? []) {
    const n = normalizeWhatsAppNumber(c?.number);
    if (!n || seen.has(n)) continue;
    seen.add(n);
    out.push({ label: (c.label ?? "").trim(), number: n });
  }
  return out;
}

/** Every WhatsApp line with a prefilled message for a given button placement. */
export function whatsappOptions(
  settings: Pick<SiteSettings, "whatsappContacts" | "whatsappMessages">,
  placement: keyof WhatsAppMessages,
  suffix?: string,
): WhatsAppOption[] {
  const base = settings.whatsappMessages[placement] ?? "";
  const message = suffix ? `${base} ${suffix}`.trim() : base;
  return whatsappContactsOf(settings).map((c, i) => ({
    label: c.label || (i === 0 ? "واتساب" : `واتساب ${i + 1}`),
    number: c.number,
    display: formatWhatsAppNumber(c.number),
    href: whatsappUrl(c.number, message) as string,
  }));
}

/** Primary line only (structured data, simple links). */
export function whatsappLink(
  settings: Pick<SiteSettings, "whatsappContacts" | "whatsappMessages">,
  placement: keyof WhatsAppMessages,
  suffix?: string,
): string | null {
  return whatsappOptions(settings, placement, suffix)[0]?.href ?? null;
}
