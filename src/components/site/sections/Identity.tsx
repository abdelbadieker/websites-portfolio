import { BadgeCheck, Brush, Code2, Globe2, LayoutTemplate, Palette, PenTool, Rocket, ShieldCheck, Receipt } from "lucide-react";
import type { SiteData } from "@/lib/types";
import type { IdentityStepId } from "@/lib/content/types";
import { pad2 } from "@/lib/utils";
import { SectionHeading } from "../primitives";
import { Reveal } from "../Reveal";

const STEP_ICONS: Record<IdentityStepId, typeof PenTool> = {
  logo: PenTool,
  brand: Brush,
  colors: Palette,
  design: LayoutTemplate,
  domain: Globe2,
  development: Code2,
  launch: Rocket,
};

export function Identity({ data }: { data: SiteData }) {
  const { identity, domain } = data.content;
  return (
    <section id="identity" className="overflow-hidden py-24 sm:py-32" aria-labelledby="identity-title">
      <div className="container-x">
        <SectionHeading
          index="04"
          eyebrow={identity.eyebrow}
          title={identity.title}
          subtitle={identity.subtitle}
          className="max-w-4xl"
          titleClassName="sm:text-[3.4rem] sm:leading-[1.2]"
        />

        {/* Seven connected steps — one continuous journey */}
        <ol className="relative mt-16 grid gap-px overflow-hidden rounded-[2rem] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {identity.steps.map((s, i) => {
            const Icon = STEP_ICONS[s.id] ?? BadgeCheck;
            return (
              <Reveal as="li" key={s.id} delay={i * 0.05} className="group relative bg-paper p-6 transition-colors duration-500 hover:bg-ink hover:text-paper">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm text-muted transition-colors group-hover:text-muted-on-ink ltr">{pad2(i + 1)}</span>
                  <Icon className="size-5 text-accent" strokeWidth={1.6} />
                </div>
                <h3 className="mt-10 font-display text-xl">{s.title}</h3>
                <p className="mt-2 text-[0.92rem] leading-7 text-muted transition-colors group-hover:text-muted-on-ink">{s.description}</p>
              </Reveal>
            );
          })}
        </ol>

        {/* Domain service */}
        <div className="mt-24 grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16" id="domain">
          <div>
            <SectionHeading eyebrow={domain.eyebrow} title={domain.title} subtitle={domain.subtitle} />
            <Reveal className="mt-10" delay={0.05}>
              {/* domain "search" illustration — example names only */}
              <div className="rounded-[1.75rem] border border-line bg-white p-5 shadow-[0_30px_60px_-40px_rgba(0,0,0,0.35)] sm:p-6">
                <div className="flex items-center gap-3 rounded-full border border-line bg-paper px-5 py-3.5" dir="ltr">
                  <Globe2 className="size-4 shrink-0 text-muted" />
                  <span className="font-medium">businessname</span>
                  <span className="ms-auto h-5 w-px animate-pulse bg-ink" />
                </div>
                <ul className="mt-4 grid gap-2" dir="ltr">
                  {domain.examples.map((ex, i) => (
                    <li key={ex} className="flex items-center justify-between rounded-2xl bg-paper-2 px-5 py-3.5">
                      <span className="font-medium">{ex}</span>
                      <span className="rounded-full bg-paper px-3 py-1 text-xs text-muted" dir="rtl">
                        {i === 0 ? "نطاق عالمي" : "نطاق جزائري"}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-center text-xs text-muted">أمثلة توضيحية — نتحقق من التوفّر الفعلي لاسم نشاطك عند بدء المشروع</p>
              </div>
            </Reveal>
          </div>

          <div className="grid content-start gap-4">
            <ol className="grid gap-3 sm:grid-cols-2">
              {domain.steps.map((s, i) => (
                <Reveal as="li" key={s.title} delay={i * 0.04} className="rounded-2xl border border-line bg-paper p-5">
                  <span className="font-display text-sm text-accent ltr">{pad2(i + 1)}</span>
                  <h3 className="mt-2 font-display text-lg">{s.title}</h3>
                  <p className="mt-1.5 text-[0.92rem] leading-7 text-muted">{s.description}</p>
                </Reveal>
              ))}
            </ol>
            <Reveal className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-ink p-6 text-paper">
                <ShieldCheck className="size-6 text-accent" strokeWidth={1.6} />
                <h3 className="mt-4 font-display text-lg">{domain.ownership.title}</h3>
                <p className="mt-2 text-[0.92rem] leading-7 text-muted-on-ink">{domain.ownership.description}</p>
              </div>
              <div className="rounded-2xl border border-accent/30 bg-accent-soft p-6">
                <Receipt className="size-6 text-accent" strokeWidth={1.6} />
                <h3 className="mt-4 font-display text-lg">أسعار واضحة</h3>
                <p className="mt-2 text-[0.92rem] leading-7 text-ink/80">{domain.pricingNote}</p>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
