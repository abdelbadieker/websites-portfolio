import { Plus } from "lucide-react";
import type { SiteData } from "@/lib/types";
import { SectionHeading } from "../primitives";

export function Faq({ data }: { data: SiteData }) {
  const { faq } = data.content;
  if (faq.items.length === 0) return null;
  return (
    <section id="faq" className="bg-paper-2 py-24 sm:py-32" aria-labelledby="faq-title">
      <div className="container-x grid gap-12 lg:grid-cols-[0.8fr_1.4fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading eyebrow={faq.eyebrow} title={faq.title} />
        </div>
        <div className="divide-y divide-line border-y border-line">
          {faq.items.map((item) => (
            <details key={item.q} className="group py-2 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-lg sm:text-xl">
                {item.q}
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line transition duration-300 group-open:rotate-45 group-open:bg-ink group-open:text-paper">
                  <Plus className="size-4" />
                </span>
              </summary>
              <p className="max-w-3xl pb-6 leading-8 text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
