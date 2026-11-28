import { ArrowLeft, Check, Play } from "lucide-react";
import type { SiteData } from "@/lib/types";
import { whatsappOptions } from "@/lib/whatsapp";
import { cn, hostOf } from "@/lib/utils";
import { BrowserFrame, ButtonLink, PhoneFrame, WhatsAppButton } from "../primitives";
import { VideoPlayer } from "./VideoPlayer";

/** Highlights the phrase «حضور رقمي» (or the given phrase) inside the headline. */
function Headline({ text, phrase = "حضور رقمي" }: { text: string; phrase?: string }) {
  const i = text.indexOf(phrase);
  if (i === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span className="relative inline-block whitespace-nowrap">
        <span className="relative z-10">{phrase}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 300 24"
          preserveAspectRatio="none"
          className="absolute -bottom-1 left-0 z-0 h-[0.42em] w-full text-accent sm:-bottom-2"
        >
          <path d="M4 16 C 70 4, 150 4, 296 12" stroke="currentColor" strokeWidth="10" strokeLinecap="round" fill="none" opacity="0.9" />
        </svg>
      </span>
      {text.slice(i + phrase.length)}
    </>
  );
}

export function Hero({ data }: { data: SiteData }) {
  const { hero } = data.content;
  const lead = data.projects[0];
  const desktop = lead?.cover ?? null;
  const mobile = lead?.images.find((im) => im.device === "mobile") ?? null;
  const wa = whatsappOptions(data.settings, "hero");
  const video = data.video;

  return (
    <section className="relative overflow-hidden pb-16 pt-8 sm:pb-24 lg:pb-28 lg:pt-12" aria-labelledby="hero-title">
      {/* soft backdrop */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-[-10%] size-[42rem] rounded-full bg-accent/[0.07] blur-3xl" />
        <div className="grain absolute inset-0 opacity-[0.25] mix-blend-multiply" />
      </div>

      {/* On phones with a video: headline → video → buttons, so the video is on the first screen. */}
      <div className={cn("container-x relative grid items-center gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-10", video && "max-lg:gap-0")}>
        <div className={cn(video && "max-lg:contents")}>
          <div className="rise" style={{ animationDelay: "0ms" }}>
            <p className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-line bg-white/60 px-4 py-1.5 text-sm text-muted backdrop-blur">
              <span className="size-1.5 rounded-full bg-accent" />
              {hero.eyebrow}
            </p>
          </div>
          <div className="rise" style={{ animationDelay: "60ms" }}>
            <h1
              id="hero-title"
              className="font-display text-[2.6rem] font-semibold leading-[1.22] sm:text-6xl sm:leading-[1.18] xl:text-[4.6rem]"
            >
              <Headline text={hero.title} />
            </h1>
          </div>
          <div className="rise" style={{ animationDelay: "120ms" }}>
            <p className="mt-7 max-w-xl text-lg leading-8 text-muted sm:text-xl sm:leading-9">{hero.subtitle}</p>
          </div>
          <div className={cn("rise", video && "max-lg:order-2")} style={{ animationDelay: "180ms" }}>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <ButtonLink href="#services" variant="ink" size="lg">
                {hero.primaryCta}
                <ArrowLeft className="size-4" />
              </ButtonLink>
              <ButtonLink href="#work" variant="ghost" size="lg">
                {hero.secondaryCta}
              </ButtonLink>
            </div>
            <div className="mt-4">
              <WhatsAppButton options={wa} label={hero.whatsappCta} variant="accent" placement="hero" className="max-sm:w-full" size="lg" />
            </div>
          </div>
          <div className={cn("rise", video && "max-lg:order-2")} style={{ animationDelay: "240ms" }}>
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-[0.95rem] text-ink/80">
              {hero.highlights.map((h) => (
                <li key={h} className="flex items-center gap-2">
                  <span className="grid size-5 place-items-center rounded-full bg-accent-soft text-accent">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  {h}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={cn("rise relative min-w-0", video && "max-lg:order-1 max-lg:mt-10")} style={{ animationDelay: "150ms" }}>
          {video ? (
            /* Promotional video (published in «إدارة الفيديو التعريفي») takes the hero spot.
               It stays inside its grid column: no negative margins (the decorative
               mockup below bleeds on purpose; a video must not be clipped). */
            <div id="video" className="relative mx-auto w-full max-w-[46rem] scroll-mt-24 pt-5">
              <div className="rounded-[2.4rem] bg-ink p-1.5 shadow-[0_50px_100px_-45px_rgba(0,0,0,0.55)] ring-1 ring-black/5 sm:p-2">
                <VideoPlayer
                  src={video.url}
                  type={video.mimeType}
                  poster={video.posterUrl}
                  title={video.title || data.content.video.title}
                  aspectRatio={video.width && video.height ? video.width / video.height : 16 / 9}
                  posterSizes="(min-width: 1280px) 40rem, (min-width: 1024px) 48vw, 100vw"
                />
              </div>
              <div className="absolute left-3 top-0 flex max-w-[calc(100%-1.5rem)] items-center gap-2.5 rounded-2xl border border-line bg-white/90 px-4 py-2.5 text-sm shadow-xl backdrop-blur sm:left-6 sm:max-w-[75%]">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-accent-ink">
                  <Play className="size-3.5 translate-x-[-1px] fill-current" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs text-muted">{data.content.video.eyebrow}</span>
                  <span className="block truncate font-display font-medium">{video.title || data.content.video.title}</span>
                </span>
              </div>
            </div>
          ) : (
          <div className="relative mx-auto max-w-[44rem] lg:me-[-4rem] xl:me-[-6rem]">
            <BrowserFrame
              image={desktop}
              host={hostOf(lead?.liveUrl) ?? lead?.title ?? null}
              priority
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="origin-bottom-left rotate-[-1.2deg]"
            />
            {(mobile || desktop) && (
              <div className="absolute -bottom-10 -right-2 w-[27%] min-w-[110px] sm:-right-8">
                <PhoneFrame image={mobile ?? desktop} priority />
              </div>
            )}
            {lead && (
              <div className="absolute -top-5 left-3 max-w-[70%] rounded-2xl border border-line bg-white/90 px-4 py-3 text-sm shadow-xl backdrop-blur sm:left-8">
                <p className="text-xs text-muted">من أعمالنا</p>
                <p className="truncate font-display font-medium">{lead.title}</p>
              </div>
            )}
          </div>
          )}
        </div>
      </div>
    </section>
  );
}
