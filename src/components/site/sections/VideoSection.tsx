import { Clapperboard } from "lucide-react";
import type { SiteData } from "@/lib/types";
import { whatsappLink } from "@/lib/whatsapp";
import { SectionHeading, WhatsAppButton } from "../primitives";
import { Reveal } from "../Reveal";
import { VideoPlayer } from "./VideoPlayer";

/**
 * Introductory video. Shows a designed placeholder until an administrator
 * uploads and publishes a video in «إدارة الفيديو التعريفي» — then the
 * player appears automatically (the publish action revalidates this page).
 */
export function VideoSection({ data }: { data: SiteData }) {
  const { video: copy } = data.content;
  const video = data.video;
  const wa = whatsappLink(data.settings, "contact");

  return (
    <section id="video" className="bg-paper-2 py-24 sm:py-32" aria-labelledby="video-title">
      <div className="container-x">
        <SectionHeading
          index="07"
          align="center"
          className="mx-auto"
          eyebrow={copy.eyebrow}
          title={video?.title || copy.title}
          subtitle={video?.description || copy.subtitle}
        />
        <Reveal className="mx-auto mt-14 max-w-5xl" y={30}>
          {video ? (
            <VideoPlayer src={video.url} type={video.mimeType} poster={video.posterUrl} title={video.title || copy.title} />
          ) : (
            <div className="relative aspect-video overflow-hidden rounded-[2rem] bg-ink text-paper" role="img" aria-label={copy.placeholderTitle}>
              <div aria-hidden className="absolute inset-0">
                <div className="absolute -left-20 -top-24 size-[26rem] rounded-full bg-accent/25 blur-3xl" />
                <div className="absolute -bottom-32 right-0 size-[22rem] rounded-full bg-white/5 blur-3xl" />
                <div className="grain absolute inset-0 opacity-30 mix-blend-overlay" />
                {/* film-strip frame */}
                <div className="absolute inset-4 rounded-[1.5rem] border border-white/10 sm:inset-6" />
                <div className="absolute inset-x-10 top-1/2 h-px bg-gradient-to-l from-transparent via-white/15 to-transparent" />
              </div>
              <div className="relative flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
                <span className="grid size-16 place-items-center rounded-full border border-white/15 bg-white/5 backdrop-blur sm:size-20">
                  <Clapperboard className="size-7 text-accent sm:size-8" strokeWidth={1.5} />
                </span>
                <p className="font-display text-2xl sm:text-4xl">{copy.placeholderTitle}</p>
                <p className="max-w-lg text-sm leading-7 text-muted-on-ink sm:text-base">{copy.placeholderText}</p>
                <WhatsAppButton href={wa} label="اسألنا على واتساب" variant="paper" placement="video" className="mt-2" />
              </div>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
