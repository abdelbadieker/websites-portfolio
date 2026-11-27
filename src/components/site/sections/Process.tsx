import type { SiteData } from "@/lib/types";
import { pad2 } from "@/lib/utils";
import { SectionHeading } from "../primitives";
import { Reveal } from "../Reveal";

export function Process({ data }: { data: SiteData }) {
  const { process } = data.content;
  return (
    <section id="process" className="py-24 sm:py-32" aria-labelledby="process-title">
      <div className="container-x">
        <SectionHeading index="06" eyebrow={process.eyebrow} title={process.title} subtitle={process.subtitle} />
        <ol className="mt-16 grid gap-4 md:grid-cols-2 lg:grid-cols-5 lg:gap-0">
          {process.steps.map((s, i) => (
            <Reveal
              as="li"
              key={s.title}
              delay={i * 0.06}
              className="group relative rounded-[1.75rem] border border-line bg-paper p-6 lg:rounded-none lg:border-y-0 lg:border-e-0 lg:border-s lg:bg-transparent lg:px-6 lg:py-2 first:lg:border-s-0"
            >
              <p className="font-display text-[3.5rem] leading-none text-paper-3 transition-colors duration-500 group-hover:text-accent ltr">
                {pad2(i + 1)}
              </p>
              <h3 className="mt-6 font-display text-xl">{s.title}</h3>
              <p className="mt-2 text-[0.95rem] leading-7 text-muted">{s.description}</p>
              <ul className="mt-5 grid gap-1.5">
                {s.deliverables.map((d) => (
                  <li key={d} className="flex items-center gap-2 text-sm text-ink/80">
                    <span className="size-1 rounded-full bg-accent" />
                    {d}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
