import { Blocks, Globe2, Layers, MessagesSquare, MonitorSmartphone, PenTool, Sparkles, Target } from "lucide-react";
import type { SiteData } from "@/lib/types";
import { SectionHeading } from "../primitives";
import { Reveal } from "../Reveal";

const ICONS = [Sparkles, PenTool, MonitorSmartphone, Blocks, MessagesSquare, Layers, Globe2, Target];

export function Why({ data }: { data: SiteData }) {
  const { why, about } = data.content;
  return (
    <section id="why" className="py-24 sm:py-32" aria-labelledby="why-title">
      <div className="container-x">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:items-end">
          <SectionHeading index="07" eyebrow={why.eyebrow} title={why.title} subtitle={why.subtitle} />
          <Reveal>
            <div className="rounded-[1.75rem] bg-paper-2 p-7 sm:p-8">
              <p className="text-sm text-muted">{about.eyebrow}</p>
              <h3 className="mt-2 font-display text-2xl">{about.title}</h3>
              <p className="mt-3 leading-8 text-ink/80">{about.text}</p>
            </div>
          </Reveal>
        </div>
        <ul className="mt-14 grid gap-px overflow-hidden rounded-[2rem] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {why.items.map((item, i) => {
            const Icon = ICONS[i % ICONS.length];
            return (
              <Reveal as="li" key={item.title} delay={(i % 4) * 0.05} className="bg-paper p-7">
                <Icon className="size-6 text-accent" strokeWidth={1.6} />
                <h3 className="mt-6 font-display text-lg">{item.title}</h3>
                <p className="mt-2 text-[0.93rem] leading-7 text-muted">{item.description}</p>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
