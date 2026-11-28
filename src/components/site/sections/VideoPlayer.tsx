"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Loader2, Play, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

type Phase = "idle" | "loading" | "playing" | "error";

/**
 * Lightweight introductory-video player.
 *
 * Loading strategy
 *  - With a poster: the poster is an optimised <Image> (it is often the hero's
 *    LCP element) and the <video> uses preload="none", so a page view downloads
 *    no video bytes at all.
 *  - When the visitor shows intent (hover / focus / touch on the play button)
 *    preload switches to "auto" so buffering starts before the click.
 *  - Without a poster we fall back to preload="metadata" so the browser can
 *    draw the first frame.
 *
 * The <video> uses `src` directly (not a <source> child) so network/decode
 * errors fire on the element and the error state can actually show.
 * Native controls appear after the first play (seek, volume, fullscreen);
 * `playsInline` keeps iOS from forcing fullscreen; nothing autoplays.
 */
export function VideoPlayer({
  src,
  poster,
  title,
  aspectRatio = 16 / 9,
  posterSizes = "(min-width: 1024px) 46rem, 100vw",
}: {
  src: string;
  type?: string;
  poster: string | null;
  title: string;
  aspectRatio?: number;
  posterSizes?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [warm, setWarm] = useState(false);
  const started = phase !== "idle";

  // Real buffering feedback while playing (not a fake timer).
  const [buffering, setBuffering] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const onWaiting = () => setBuffering(true);
    const onCanPlay = () => setBuffering(false);
    const onPlaying = () => {
      setBuffering(false);
      setPhase("playing");
    };
    // An error while only warming up (before any click) is shown when the visitor presses play.
    const onError = () => setPhase((p) => (p === "idle" ? p : "error"));
    v.addEventListener("waiting", onWaiting);
    v.addEventListener("canplay", onCanPlay);
    v.addEventListener("playing", onPlaying);
    v.addEventListener("error", onError);
    return () => {
      v.removeEventListener("waiting", onWaiting);
      v.removeEventListener("canplay", onCanPlay);
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("error", onError);
    };
  }, []);

  const warmUp = () => setWarm(true);

  const start = async () => {
    const v = ref.current;
    if (!v) return;
    setWarm(true);
    if (v.error) {
      setPhase("error");
      return;
    }
    setPhase("loading");
    try {
      await v.play();
      v.focus({ preventScroll: true }); // keyboard users land on the player controls
    } catch (err) {
      // NotAllowedError (autoplay policy) keeps controls usable; real load errors arrive via "error".
      if ((err as DOMException)?.name !== "AbortError") setPhase((p) => (p === "loading" ? "idle" : p));
    }
  };

  const retry = () => {
    const v = ref.current;
    if (!v) return;
    setPhase("loading");
    v.load();
    void v.play().catch(() => undefined);
  };

  const preload = poster ? (warm ? "auto" : "none") : "metadata";

  return (
    <div
      className="relative w-full overflow-hidden rounded-[2rem] bg-ink shadow-[0_50px_100px_-50px_rgba(0,0,0,0.6)]"
      style={{ aspectRatio: String(aspectRatio) }}
    >
      <video
        ref={ref}
        src={src}
        className="absolute inset-0 h-full w-full bg-ink object-contain"
        controls={started && phase !== "error"}
        playsInline
        preload={preload}
        poster={!poster ? undefined : started ? poster : undefined}
        aria-label={title}
        controlsList="nodownload"
        tabIndex={started ? 0 : -1}
      >
        متصفحك لا يدعم تشغيل الفيديو.
      </video>

      {/* Optimised poster (shown until the first play) */}
      {poster && !started && (
        <Image src={poster} alt="" fill sizes={posterSizes} preload className="object-cover" aria-hidden />
      )}

      {!started && (
        <button
          type="button"
          onClick={start}
          onPointerEnter={warmUp}
          onFocus={warmUp}
          onTouchStart={warmUp}
          className="group absolute inset-0 grid place-items-center bg-gradient-to-t from-black/45 via-black/5 to-transparent focus-visible:outline-none"
          aria-label={`تشغيل الفيديو: ${title}`}
        >
          <span className="grid size-20 place-items-center rounded-full bg-accent text-accent-ink shadow-2xl ring-0 ring-white/70 transition duration-500 ease-out-expo group-hover:scale-110 group-focus-visible:ring-4 sm:size-24">
            <Play className="size-8 translate-x-[-2px] fill-current sm:size-9" aria-hidden />
          </span>
        </button>
      )}

      {(phase === "loading" || (phase === "playing" && buffering)) && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center" role="status" aria-live="polite">
          <span className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-sm text-white backdrop-blur">
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
            جارٍ تحميل الفيديو…
          </span>
        </div>
      )}

      {phase === "error" && (
        <div className="absolute inset-0 grid place-items-center bg-ink/90 p-6 text-center text-paper" role="alert">
          <div>
            <p>تعذر تحميل الفيديو حالياً.</p>
            <button
              type="button"
              onClick={retry}
              className={cn(
                "mt-4 inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm transition hover:bg-white/10",
              )}
            >
              <RotateCcw className="size-4" aria-hidden />
              إعادة المحاولة
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
