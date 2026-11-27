"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpLeft, ChevronLeft, ChevronRight, ExternalLink, Images, Monitor, Smartphone, X } from "lucide-react";
import type { PublicProject } from "@/lib/types";
import { cn, hostOf, pad2 } from "@/lib/utils";
import { BrowserFrame, Pill, PhoneFrame } from "../primitives";
import { Reveal } from "../Reveal";

export function ProjectsShowcase({ projects }: { projects: PublicProject[] }) {
  const [active, setActive] = useState<{ project: PublicProject; index: number } | null>(null);

  return (
    <>
      <div className="mt-16 grid gap-24 sm:mt-20 sm:gap-32">
        {projects.map((p, i) => (
          <ProjectFeature key={p.id} project={p} index={i} onOpen={(index) => setActive({ project: p, index })} />
        ))}
      </div>
      <AnimatePresence>
        {active && <Gallery project={active.project} start={active.index} onClose={() => setActive(null)} />}
      </AnimatePresence>
    </>
  );
}

function ProjectFeature({ project, index, onOpen }: { project: PublicProject; index: number; onOpen: (i: number) => void }) {
  const flip = index % 2 === 1;
  const mobile = project.images.find((im) => im.device === "mobile") ?? null;
  const coverIndex = Math.max(0, project.images.findIndex((im) => im.id === project.cover?.id));
  const extras = project.images.filter((im) => im.id !== project.cover?.id && im.device !== "mobile").slice(0, 3);

  return (
    <article className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14" aria-labelledby={`p-${project.id}`}>
      <Reveal className={cn("relative lg:col-span-7", flip && "lg:order-2")} y={40}>
        <button
          type="button"
          onClick={() => onOpen(coverIndex)}
          className="group block w-full text-start"
          aria-label={`عرض صور مشروع ${project.title}`}
        >
          <div className="transition duration-700 ease-out-expo group-hover:-translate-y-1.5">
            <BrowserFrame image={project.cover} host={hostOf(project.liveUrl) ?? project.title} tone="dark" />
          </div>
          {mobile && (
            <div className={cn("absolute -bottom-8 w-[24%] min-w-[96px]", flip ? "-left-3 sm:-left-6" : "-right-3 sm:-right-6")}>
              <PhoneFrame image={mobile} />
            </div>
          )}
          <span className="absolute left-4 top-14 inline-flex items-center gap-2 rounded-full bg-ink/80 px-3.5 py-1.5 text-xs text-paper opacity-0 backdrop-blur transition group-hover:opacity-100 group-focus-visible:opacity-100">
            <Images className="size-3.5" /> {project.images.length} صورة
          </span>
        </button>
      </Reveal>

      <Reveal className={cn("lg:col-span-5", flip && "lg:order-1")} delay={0.08}>
        <div className="flex items-center gap-3 text-sm text-muted-on-ink">
          <span className="font-display text-accent ltr">{pad2(index + 1)}</span>
          <span className="h-px w-8 bg-line-on-ink" />
          <span>{project.categoryLabel}</span>
        </div>
        <h3 id={`p-${project.id}`} className="mt-4 font-display text-3xl sm:text-4xl">
          {project.title}
        </h3>
        {project.summary && <p className="mt-4 text-lg leading-8 text-muted-on-ink">{project.summary}</p>}

        {project.features.length > 0 && (
          <ul className="mt-7 grid gap-3">
            {project.features.slice(0, 5).map((f) => (
              <li key={f.title} className="flex gap-3">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
                <span>
                  <span className="font-medium text-paper">{f.title}</span>
                  {f.description && <span className="text-muted-on-ink"> — {f.description}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}

        {project.technologies.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {project.technologies.slice(0, 5).map((t, i) => (
              <Pill key={`${i}-${t}`} tone="dark" className="ltr">
                {t.replace(/\s*\(.*\)\s*$/, "")}
              </Pill>
            ))}
          </div>
        )}

        {extras.length > 0 && (
          <div className="mt-8 grid grid-cols-3 gap-3">
            {extras.map((im) => (
              <button
                key={im.id}
                type="button"
                onClick={() => onOpen(project.images.findIndex((x) => x.id === im.id))}
                className="relative aspect-[16/10] overflow-hidden rounded-xl border border-line-on-ink transition hover:border-paper/40"
                aria-label={im.caption ?? `صورة من ${project.title}`}
              >
                <Image src={im.url} alt={im.alt} fill sizes="12rem" className="object-cover object-top" />
              </button>
            ))}
          </div>
        )}

        <div className="mt-9 flex flex-wrap gap-3">
          <Link
            href={`/projects/${project.slug}`}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-paper px-6 text-sm font-medium text-ink transition hover:bg-paper-2"
          >
            تفاصيل المشروع
            <ArrowUpLeft className="size-4" />
          </Link>
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-line-on-ink px-6 text-sm transition hover:bg-white/5"
            >
              زيارة الموقع
              <ExternalLink className="size-4" />
            </a>
          )}
        </div>
      </Reveal>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Full-screen gallery                                                 */
/* ------------------------------------------------------------------ */
function Gallery({ project, start, onClose }: { project: PublicProject; start: number; onClose: () => void }) {
  const [index, setIndex] = useState(start);
  const count = project.images.length;
  const go = useCallback((d: number) => setIndex((i) => (i + d + count) % count), [count]);
  const image = project.images[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // RTL: the left arrow moves forward
      if (e.key === "ArrowLeft") go(1);
      if (e.key === "ArrowRight") go(-1);
    };
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [go, onClose]);

  if (!image) return null;
  const isMobile = image.device === "mobile";

  return (
    <motion.div
      className="fixed inset-0 z-[70] flex flex-col bg-[#0b0b0b]/96 text-paper backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={`صور مشروع ${project.title}`}
    >
      <div className="container-x flex h-16 shrink-0 items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-display text-lg">{project.title}</p>
          <p className="text-xs text-muted-on-ink">
            <span className="ltr">
              {index + 1} / {count}
            </span>
            {image.caption && <> · {image.caption}</>}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-line-on-ink hover:bg-white/10"
          aria-label="إغلاق"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-16">
        <AnimatePresence mode="wait">
          <motion.div
            key={image.id}
            className={cn("relative h-full w-full", isMobile ? "max-w-[min(26rem,100%)]" : "max-w-6xl")}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.25 }}
          >
            <Image src={image.url} alt={image.alt} fill sizes="90vw" className="object-contain" preload />
          </motion.div>
        </AnimatePresence>
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute right-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:right-4"
              aria-label="الصورة السابقة"
            >
              <ChevronRight className="size-6" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute left-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:left-4"
              aria-label="الصورة التالية"
            >
              <ChevronLeft className="size-6" />
            </button>
          </>
        )}
      </div>

      <div className="no-scrollbar container-x flex shrink-0 gap-2 overflow-x-auto py-4">
        {project.images.map((im, i) => (
          <button
            key={im.id}
            type="button"
            onClick={() => setIndex(i)}
            className={cn(
              "relative h-14 shrink-0 overflow-hidden rounded-lg border-2 transition",
              im.device === "mobile" ? "w-8" : "w-24",
              i === index ? "border-accent" : "border-transparent opacity-60 hover:opacity-100",
            )}
            aria-label={`الصورة ${i + 1}`}
            aria-current={i === index}
          >
            <Image src={im.url} alt="" fill sizes="6rem" className="object-cover object-top" />
            <span className="absolute bottom-0.5 left-0.5 rounded bg-black/60 p-0.5">
              {im.device === "mobile" ? <Smartphone className="size-2.5" /> : <Monitor className="size-2.5" />}
            </span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}
