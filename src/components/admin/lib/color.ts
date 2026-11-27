// Colour helpers for the settings editor (client-safe).
export const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function channel(v: number) {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number | null {
  if (!HEX_RE.test(hex)) return null;
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio between two #rrggbb colours (1–21), or null if invalid. */
export function contrastRatio(a: string, b: string): number | null {
  const la = luminance(a);
  const lb = luminance(b);
  if (la === null || lb === null) return null;
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export interface Palette {
  name: string;
  primary: string;
  ink: string;
  paper: string;
}

export const SUGGESTED_PALETTES: Palette[] = [
  { name: "برتقالي دافئ (الافتراضي)", primary: "#E4572E", ink: "#121212", paper: "#F5F2EC" },
  { name: "أزرق احترافي", primary: "#1D4ED8", ink: "#0F172A", paper: "#F4F6FA" },
  { name: "أخضر طبيعي", primary: "#15803D", ink: "#14201A", paper: "#F3F5EF" },
  { name: "بنفسجي عصري", primary: "#6D28D9", ink: "#17132A", paper: "#F6F4FB" },
  { name: "تركوازي هادئ", primary: "#0F766E", ink: "#10201F", paper: "#F1F6F5" },
  { name: "أحمر قرمزي", primary: "#B91C1C", ink: "#1A1212", paper: "#F8F3F1" },
];
