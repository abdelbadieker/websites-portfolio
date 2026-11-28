import { defaultSettings } from "./defaults";
import { conform } from "./merge";
import type { SiteSettings } from "./types";

/**
 * Settings from storage → current shape. Migrates the legacy single
 * `whatsappNumber` field into `whatsappContacts` before sanitising, so
 * older saved settings keep working.
 */
export function conformSettings(raw: unknown): SiteSettings {
  const src: Record<string, unknown> =
    raw && typeof raw === "object" && !Array.isArray(raw) ? { ...(raw as Record<string, unknown>) } : {};
  if (!Array.isArray(src.whatsappContacts) && typeof src.whatsappNumber === "string" && src.whatsappNumber.trim()) {
    src.whatsappContacts = [{ label: "", number: src.whatsappNumber }];
  }
  return conform<SiteSettings>(defaultSettings, src);
}
