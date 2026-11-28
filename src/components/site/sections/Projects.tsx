import type { SiteData } from "@/lib/types";
import { whatsappOptions } from "@/lib/whatsapp";
import { SectionHeading, WhatsAppButton } from "../primitives";
import { Reveal } from "../Reveal";
import { ProjectsShowcase } from "./ProjectsShowcase";

export function Projects({ data }: { data: SiteData }) {
  const { projects: copy } = data.content;
  const wa = whatsappOptions(data.settings, "projects");

  return (
    <section id="work" className="relative bg-ink py-24 text-paper sm:py-32" aria-labelledby="work-title">
      <div className="container-x">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading index="01" tone="dark" eyebrow={copy.eyebrow} title={copy.title} subtitle={copy.subtitle} />
          <Reveal className="max-w-sm">
            <p className="border-s-2 border-accent ps-4 text-[0.98rem] leading-7 text-muted-on-ink">{copy.experienceNote}</p>
          </Reveal>
        </div>

        {data.projects.length > 0 ? (
          <ProjectsShowcase projects={data.projects} />
        ) : (
          <p className="mt-16 rounded-3xl border border-dashed border-line-on-ink p-10 text-center text-muted-on-ink">{copy.emptyText}</p>
        )}

        <Reveal className="mt-20 sm:mt-28">
          <div className="grid items-center gap-8 rounded-[2rem] border border-line-on-ink bg-ink-2 p-8 sm:p-12 lg:grid-cols-[1fr_auto]">
            <div>
              <h3 className="font-display text-2xl sm:text-3xl">{copy.afterCtaTitle}</h3>
              <p className="mt-3 max-w-2xl text-muted-on-ink">{copy.afterCtaText}</p>
            </div>
            <WhatsAppButton options={wa} label={copy.afterCtaButton} placement="projects" size="lg" className="max-sm:w-full" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
