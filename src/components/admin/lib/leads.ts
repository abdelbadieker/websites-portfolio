// Lead helpers shared by the inbox, detail page and CSV export (client-safe).
import { whatsappUrl } from "@/lib/whatsapp";

/** wa.me link to the lead's own number with a short Arabic greeting. */
export function leadWhatsAppUrl(phone: string, name: string): string | null {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return whatsappUrl(phone, `السلام عليكم ${first}، شكراً لتواصلك معنا بخصوص مشروعك. هل يناسبك أن نتحدث الآن؟`.replace(/\s+،/, "،"));
}

/** tel: link that keeps only + and digits. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
