// Single source of truth for WhatsApp links. The number and messages come
// from admin Settings (site_config.settings) — never hardcode them elsewhere.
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

export function whatsappLink(
  settings: Pick<SiteSettings, "whatsappNumber" | "whatsappMessages">,
  placement: keyof WhatsAppMessages,
  suffix?: string,
): string | null {
  const base = settings.whatsappMessages[placement] ?? "";
  const message = suffix ? `${base} ${suffix}`.trim() : base;
  return whatsappUrl(settings.whatsappNumber, message);
}
