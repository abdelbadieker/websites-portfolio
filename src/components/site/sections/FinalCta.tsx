import { ArrowLeft } from "lucide-react";
import type { SiteData } from "@/lib/types";
import { whatsappOptions } from "@/lib/whatsapp";
import { ButtonLink, WhatsAppButton } from "../primitives";
import { Reveal } from "../Reveal";

export function FinalCta({ data }: { data: SiteData }) {
  const { finalCta } = data.content;
  const wa = whatsappOptions(data.settings, "final");
  return (
    <section className="px-3 sm:px-5" aria-labelledby="final-cta-title">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-accent px-6 py-20 text-accent-ink sm:px-12 sm:py-28">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 -top-32 size-[30rem] rounded-full bg-white/15 blur-3xl" />
          <div className="absolute -bottom-40 right-[-5%] size-[28rem] rounded-full bg-black/15 blur-3xl" />
          <div className="grain absolute inset-0 opacity-25 mix-blend-overlay" />
        </div>
        <Reveal className="relative mx-auto max-w-4xl text-center">
          <h2 id="final-cta-title" className="font-display text-[2.3rem] leading-[1.25] sm:text-6xl sm:leading-[1.2]">
            {finalCta.title}
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 opacity-85">{finalCta.text}</p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <ButtonLink href="#contact" variant="ink" size="lg" className="max-sm:w-full">
              {finalCta.button}
              <ArrowLeft className="size-4" />
            </ButtonLink>
            <WhatsAppButton options={wa} label={finalCta.whatsappButton} variant="paper" size="lg" placement="final" className="max-sm:w-full" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
