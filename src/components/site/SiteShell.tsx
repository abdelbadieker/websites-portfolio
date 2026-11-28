import type { CSSProperties } from "react";
import type { SiteData } from "@/lib/types";
import { whatsappOptions } from "@/lib/whatsapp";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { FloatingWhatsApp } from "./FloatingWhatsApp";

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function luminance(hex: string) {
  let h = hex.slice(1);
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Brand colours from admin settings → CSS variables (no rebuild needed). */
export function brandStyle(colors: SiteData["settings"]["colors"]): CSSProperties {
  const style: Record<string, string> = {};
  if (HEX.test(colors.primary)) {
    style["--accent"] = colors.primary;
    style["--accent-ink"] = luminance(colors.primary) > 0.45 ? "#121212" : "#ffffff";
  }
  if (HEX.test(colors.ink)) style["--ink"] = colors.ink;
  if (HEX.test(colors.paper)) style["--paper"] = colors.paper;
  return style as CSSProperties;
}

/** Header, footer, brand colours and floating WhatsApp button around public pages. */
export function SiteShell({ data, preview = false, children }: { data: SiteData; preview?: boolean; children: React.ReactNode }) {
  const { settings } = data;
  return (
    <div id="top" data-brand style={brandStyle(settings.colors)} className="relative min-h-dvh bg-paper text-ink" data-preview={preview || undefined}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:right-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-paper"
      >
        تخطَّ إلى المحتوى
      </a>
      <Header
        brandName={settings.brandName}
        logoUrl={settings.logoUrl}
        whatsappOptions={whatsappOptions(settings, "hero")}
        ctaLabel="ابدأ مشروعك"
      />
      {children}
      <Footer data={data} />
      <FloatingWhatsApp options={whatsappOptions(settings, "floating")} label={data.content.hero.whatsappCta} />
    </div>
  );
}
