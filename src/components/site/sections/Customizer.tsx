"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  Check,
  Info,
  Monitor,
  Moon,
  ShoppingBag,
  Smartphone,
  Sun,
  Briefcase,
  UtensilsCrossed,
  Home,
  MapPin,
  CalendarDays,
  Star,
} from "lucide-react";
import type { CustomizerCategoryId, SiteContent } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../primitives";

const CATEGORY_ICONS: Record<CustomizerCategoryId, typeof Building2> = {
  restaurant: UtensilsCrossed,
  ecommerce: ShoppingBag,
  services: Briefcase,
  "real-estate": Home,
  business: Building2,
};

const RECOMMENDED: Record<CustomizerCategoryId, string[]> = {
  restaurant: ["#B5462A", "#5E7A2E", "#8C1D40"],
  ecommerce: ["#C2417A", "#1F1F1F", "#6D4AFF"],
  services: ["#1F3C88", "#0F766E", "#5B4B8A"],
  "real-estate": ["#0B6E4F", "#A8741A", "#334155"],
  business: ["#2457D6", "#C2410C", "#0E7490"],
};

const ALL_SWATCHES = ["#E4572E", "#B5462A", "#C2417A", "#6D4AFF", "#2457D6", "#1F3C88", "#0E7490", "#0F766E", "#0B6E4F", "#5E7A2E", "#A8741A", "#1F1F1F"];

function readableOn(hex: string) {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6 ? "#121212" : "#ffffff";
}

export function Customizer({ copy }: { copy: SiteContent["customizer"] }) {
  const cats = copy.categories;
  const [catId, setCatId] = useState<CustomizerCategoryId>(cats[0]?.id ?? "restaurant");
  const cat = cats.find((c) => c.id === catId) ?? cats[0];
  const [color, setColor] = useState(RECOMMENDED[catId]?.[0] ?? "#E4572E");
  const [dark, setDark] = useState(false);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");

  const demoStyle = useMemo(
    () =>
      ({
        "--demo": color,
        "--demo-ink": readableOn(color),
        "--demo-bg": dark ? "#141414" : "#ffffff",
        "--demo-fg": dark ? "#F3F1EC" : "#151515",
        "--demo-soft": dark ? "#202020" : "#F4F2EE",
        "--demo-line": dark ? "rgba(255,255,255,.1)" : "rgba(0,0,0,.08)",
      }) as React.CSSProperties,
    [color, dark],
  );

  if (!cat) return null;

  const pickCategory = (id: CustomizerCategoryId) => {
    setCatId(id);
    setColor(RECOMMENDED[id]?.[0] ?? color);
  };

  return (
    <section id="customize" className="bg-ink py-24 text-paper sm:py-32" aria-labelledby="customize-title">
      <div className="container-x">
        <SectionHeading index="05" tone="dark" eyebrow={copy.eyebrow} title={copy.title} subtitle={copy.subtitle} />

        <div className="mt-14 grid gap-8 lg:grid-cols-[22rem_1fr] lg:gap-10">
          {/* Controls */}
          <div className="grid content-start gap-8">
            <fieldset>
              <legend className="mb-3 text-sm text-muted-on-ink"><span className="ltr">1.</span> اختر نوع النشاط</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                {cats.map((c) => {
                  const Icon = CATEGORY_ICONS[c.id] ?? Building2;
                  const on = c.id === cat.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => pickCategory(c.id)}
                      aria-pressed={on}
                      className={cn(
                        "flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-start text-[0.92rem] transition",
                        on ? "border-paper bg-paper text-ink" : "border-line-on-ink hover:border-paper/40",
                      )}
                    >
                      <Icon className="size-4 shrink-0" strokeWidth={1.7} />
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-3 text-sm text-muted-on-ink"><span className="ltr">2.</span> اختر اللون الرئيسي</legend>
              <p className="mb-2 text-xs text-muted-on-ink">ألوان نقترحها لهذا النشاط</p>
              <div className="flex flex-wrap gap-2">
                {RECOMMENDED[cat.id].map((c) => (
                  <Swatch key={c} color={c} active={c === color} onClick={() => setColor(c)} large />
                ))}
              </div>
              <p className="mb-2 mt-4 text-xs text-muted-on-ink">أو اختر لوناً آخر</p>
              <div className="flex flex-wrap items-center gap-2">
                {ALL_SWATCHES.map((c) => (
                  <Swatch key={c} color={c} active={c === color} onClick={() => setColor(c)} />
                ))}
                <label className="relative grid size-8 cursor-pointer place-items-center overflow-hidden rounded-full border border-dashed border-paper/40 text-xs" title="لون مخصص">
                  +
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="absolute inset-0 cursor-pointer opacity-0"
                    aria-label="اختيار لون مخصص"
                  />
                </label>
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-3 text-sm text-muted-on-ink"><span className="ltr">3.</span> النمط وطريقة العرض</legend>
              <div className="flex flex-wrap gap-2">
                <Toggle on={!dark} onClick={() => setDark(false)} icon={<Sun className="size-4" />} label="فاتح" />
                <Toggle on={dark} onClick={() => setDark(true)} icon={<Moon className="size-4" />} label="داكن" />
                <span className="mx-1 w-px bg-line-on-ink" />
                <Toggle on={device === "desktop"} onClick={() => setDevice("desktop")} icon={<Monitor className="size-4" />} label="حاسوب" />
                <Toggle on={device === "mobile"} onClick={() => setDevice("mobile")} icon={<Smartphone className="size-4" />} label="هاتف" />
              </div>
            </fieldset>

            <div className="rounded-2xl border border-line-on-ink p-5">
              <p className="text-sm text-muted-on-ink">الأقسام المقترحة لهذا النوع</p>
              <ol className="mt-3 flex flex-wrap gap-1.5">
                {cat.sections.map((s, i) => (
                  <li key={s} className="flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-sm">
                    <span className="text-[11px] text-muted-on-ink ltr">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
              <p className="mt-5 text-sm text-muted-on-ink">ميزات مناسبة</p>
              <ul className="mt-3 grid gap-2">
                {cat.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-[0.95rem]">
                    <Check className="size-4 shrink-0" style={{ color }} strokeWidth={2.5} />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Live preview */}
          <div className="min-w-0">
            <div className="sticky top-24 rounded-[2rem] bg-ink-2 p-3 sm:p-6">
              <motion.div
                layout
                transition={{ type: "spring", stiffness: 200, damping: 26 }}
                className={cn("mx-auto overflow-hidden border border-white/10 shadow-2xl", device === "mobile" ? "max-w-[22rem] rounded-[2rem]" : "rounded-2xl")}
              >
                <div className="flex h-8 items-center gap-1.5 bg-[#222] px-3" dir="ltr">
                  <i className="size-2 rounded-full bg-[#ff5f57]" />
                  <i className="size-2 rounded-full bg-[#febc2e]" />
                  <i className="size-2 rounded-full bg-[#28c840]" />
                </div>
                <div style={demoStyle} className="bg-[var(--demo-bg)] text-[var(--demo-fg)] transition-colors duration-500">
                  <AnimatePresence mode="wait">
                    <motion.div key={cat.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                      <DemoSite cat={cat} mobile={device === "mobile"} />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
              <p className="mt-4 flex items-start justify-center gap-2 text-center text-xs leading-6 text-muted-on-ink">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                {copy.disclaimer}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Swatch({ color, active, onClick, large }: { color: string; active: boolean; onClick: () => void; large?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`اللون ${color}`}
      aria-pressed={active}
      className={cn(
        "grid place-items-center rounded-full ring-offset-2 ring-offset-ink transition",
        large ? "size-10" : "size-8",
        active ? "ring-2 ring-paper" : "hover:scale-110",
      )}
      style={{ background: color }}
    >
      {active && <Check className="size-4" style={{ color: readableOn(color) }} strokeWidth={3} />}
    </button>
  );
}

function Toggle({ on, onClick, icon, label }: { on: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm transition",
        on ? "border-paper bg-paper text-ink" : "border-line-on-ink hover:border-paper/40",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Demo website (illustrative — fictional sample brand)                */
/* ------------------------------------------------------------------ */
type Cat = SiteContent["customizer"]["categories"][number];

function DemoSite({ cat, mobile }: { cat: Cat; mobile: boolean }) {
  const Icon = CATEGORY_ICONS[cat.id] ?? Building2;
  return (
    <div className="text-[13px] leading-6">
      {/* nav */}
      <div className="flex items-center justify-between border-b border-[var(--demo-line)] px-5 py-3">
        <span className="flex items-center gap-2 font-display font-semibold">
          <span className="grid size-7 place-items-center rounded-lg bg-[var(--demo)] text-[var(--demo-ink)]">
            <Icon className="size-3.5" />
          </span>
          {cat.sampleName}
        </span>
        {!mobile ? (
          <span className="flex gap-4 text-[12px] opacity-70">
            {cat.sections.slice(0, 4).map((s) => (
              <span key={s}>{s}</span>
            ))}
          </span>
        ) : (
          <span className="flex flex-col gap-1">
            <i className="h-0.5 w-4 rounded bg-current" />
            <i className="h-0.5 w-4 rounded bg-current" />
          </span>
        )}
      </div>

      {/* hero */}
      <div className={cn("grid gap-5 px-5 py-8", !mobile && "grid-cols-[1.2fr_1fr] items-center py-10")}>
        <div>
          <span className="inline-block rounded-full px-2.5 py-0.5 text-[11px]" style={{ background: "color-mix(in oklab, var(--demo) 16%, transparent)", color: "var(--demo)" }}>
            {cat.label}
          </span>
          <p className={cn("mt-3 font-display font-semibold leading-snug", mobile ? "text-xl" : "text-2xl")}>{cat.tagline}</p>
          <div className="mt-5 flex gap-2">
            <span className="rounded-full bg-[var(--demo)] px-4 py-1.5 text-[12px] font-medium text-[var(--demo-ink)]">{cat.sections[2] ?? cat.sections[1]}</span>
            <span className="rounded-full border border-[var(--demo-line)] px-4 py-1.5 text-[12px]">{cat.sections[cat.sections.length - 1]}</span>
          </div>
        </div>
        <div className="aspect-[4/3] rounded-2xl" style={{ background: "linear-gradient(135deg, color-mix(in oklab, var(--demo) 70%, #000), var(--demo))" }}>
          <div className="grid h-full place-items-center">
            <Icon className="size-10 text-white/80" strokeWidth={1.3} />
          </div>
        </div>
      </div>

      {/* category-specific block */}
      <div className="bg-[var(--demo-soft)] px-5 py-6">
        <p className="mb-3 font-display font-semibold">{cat.sections[1]}</p>
        <DemoGrid id={cat.id} mobile={mobile} />
      </div>

      {/* features strip */}
      <div className="flex flex-wrap gap-1.5 px-5 py-5">
        {cat.features.slice(0, mobile ? 3 : 5).map((f) => (
          <span key={f} className="rounded-full border border-[var(--demo-line)] px-2.5 py-0.5 text-[11px]">
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}

function DemoGrid({ id, mobile }: { id: CustomizerCategoryId; mobile: boolean }) {
  const cols = mobile ? "grid-cols-2" : "grid-cols-3";
  const card = "rounded-xl bg-[var(--demo-bg)] p-2.5";
  const bar = (w: string) => <span className={cn("block h-1.5 rounded-full bg-current opacity-15", w)} />;

  if (id === "restaurant") {
    return (
      <div className={cn("grid gap-2", cols)}>
        {[0, 1, 2].slice(0, mobile ? 2 : 3).map((i) => (
          <div key={i} className={cn(card, "flex items-center gap-2")}>
            <span className="size-9 shrink-0 rounded-lg" style={{ background: "color-mix(in oklab, var(--demo) 25%, transparent)" }} />
            <div className="flex-1 space-y-1.5">
              {bar("w-9/12")}
              {bar("w-5/12")}
            </div>
          </div>
        ))}
        <div className={cn(card, "col-span-full flex items-center justify-between")}>
          <span className="flex items-center gap-2 text-[12px]">
            <CalendarDays className="size-3.5" style={{ color: "var(--demo)" }} /> حجز طاولة
          </span>
          <span className="rounded-full bg-[var(--demo)] px-3 py-0.5 text-[11px] text-[var(--demo-ink)]">احجز</span>
        </div>
      </div>
    );
  }
  if (id === "ecommerce") {
    return (
      <div className={cn("grid gap-2", cols)}>
        {[0, 1, 2].slice(0, mobile ? 2 : 3).map((i) => (
          <div key={i} className={card}>
            <span className="block aspect-square rounded-lg" style={{ background: `color-mix(in oklab, var(--demo) ${18 + i * 10}%, transparent)` }} />
            <div className="mt-2 space-y-1.5">{bar("w-10/12")}</div>
            <span className="mt-2 block rounded-full bg-[var(--demo)] py-0.5 text-center text-[10px] text-[var(--demo-ink)]">أضف إلى السلة</span>
          </div>
        ))}
      </div>
    );
  }
  if (id === "real-estate") {
    return (
      <div className={cn("grid gap-2", cols)}>
        {[0, 1, 2].slice(0, mobile ? 2 : 3).map((i) => (
          <div key={i} className={card}>
            <span className="block aspect-[4/3] rounded-lg" style={{ background: `color-mix(in oklab, var(--demo) ${20 + i * 8}%, transparent)` }} />
            <p className="mt-2 flex items-center gap-1 text-[11px] opacity-70">
              <MapPin className="size-3" style={{ color: "var(--demo)" }} /> الموقع
            </p>
            {bar("w-8/12")}
          </div>
        ))}
      </div>
    );
  }
  if (id === "services") {
    return (
      <div className={cn("grid gap-2", cols)}>
        {[0, 1, 2].slice(0, mobile ? 2 : 3).map((i) => (
          <div key={i} className={cn(card, "space-y-2")}>
            <span className="grid size-7 place-items-center rounded-lg" style={{ background: "color-mix(in oklab, var(--demo) 20%, transparent)" }}>
              <Briefcase className="size-3.5" style={{ color: "var(--demo)" }} />
            </span>
            {bar("w-9/12")}
            {bar("w-11/12")}
          </div>
        ))}
        <div className={cn(card, "col-span-full flex items-center gap-1.5")}>
          {[0, 1, 2, 3, 4].map((s) => (
            <Star key={s} className="size-3 fill-current" style={{ color: "var(--demo)" }} />
          ))}
          <span className="ms-2 flex-1">{bar("w-7/12")}</span>
        </div>
      </div>
    );
  }
  return (
    <div className={cn("grid gap-2", cols)}>
      {[0, 1, 2].slice(0, mobile ? 2 : 3).map((i) => (
        <div key={i} className={cn(card, "space-y-2")}>
          <span className="block h-1 w-8 rounded-full bg-[var(--demo)]" />
          {bar("w-10/12")}
          {bar("w-7/12")}
        </div>
      ))}
    </div>
  );
}
