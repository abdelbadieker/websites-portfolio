import { ArrowUpLeft, Fingerprint, Globe2, LayoutTemplate, Palette, Puzzle } from "lucide-react";
import type { SiteData } from "@/lib/types";
import type { ServiceId } from "@/lib/content/types";
import { whatsappLink } from "@/lib/whatsapp";
import { pad2 } from "@/lib/utils";
import { SectionHeading } from "../primitives";
import { Reveal } from "../Reveal";

const ICONS: Record<ServiceId, typeof Fingerprint> = {
  identity: Fingerprint,
  domain: Globe2,
  website: LayoutTemplate,
  customization: Palette,
  advanced: Puzzle,
};

export function Services({ data }: { data: SiteData }) {
  const { services } = data.content;
  return (
    <section id="services" className="py-24 sm:py-32" aria-labelledby="services-title">
      <div className="container-x grid gap-14 lg:grid-cols-[0.85fr_1.4fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading index="02" eyebrow={services.eyebrow} title={services.title} subtitle={services.subtitle} />
        </div>

        <ol className="border-t border-line">
          {services.items.map((s, i) => {
            const Icon = ICONS[s.id] ?? Puzzle;
            const href = whatsappLink(data.settings, "services", `${s.title}.`);
            return (
              <Reveal as="li" key={s.id} delay={i * 0.04} className="group border-b border-line">
                <div className="grid gap-5 py-9 sm:grid-cols-[4.5rem_1fr] sm:gap-8 sm:py-11">
                  <div className="flex items-center gap-4 sm:block">
                    <span className="font-display text-sm text-muted ltr">{pad2(i + 1)}</span>
                    <span className="grid size-12 place-items-center rounded-2xl bg-paper-2 text-ink transition duration-500 group-hover:bg-accent group-hover:text-accent-ink sm:mt-4">
                      <Icon className="size-5" strokeWidth={1.6} />
                    </span>
                  </div>
                  <div>
                    <div className="flex items-start justify-between gap-6">
                      <h3 className="font-display text-2xl sm:text-[1.9rem]">{s.title}</h3>
                      <a
                        href={href ?? "#contact"}
                        {...(href ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        data-cta={`whatsapp-service-${s.id}`}
                        className="mt-1 hidden shrink-0 items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-sm text-muted transition hover:border-ink hover:text-ink sm:inline-flex"
                        aria-label={`استفسر عن ${s.title}`}
                      >
                        استفسر
                        <ArrowUpLeft className="size-3.5" />
                      </a>
                    </div>
                    <p className="mt-3 max-w-2xl text-[1.05rem] leading-8 text-muted">{s.description}</p>
                    <ul className="mt-6 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
                      {s.points.map((p) => (
                        <li key={p} className="flex items-start gap-3 text-[0.98rem] leading-7">
                          <span className="mt-[0.7rem] h-px w-4 shrink-0 bg-accent" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
