"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";

/**
 * Responsive MP4 player: custom poster + big play button, then the native
 * controls (play/pause, seek, volume, fullscreen). `playsInline` keeps iOS
 * from forcing fullscreen; `preload="metadata"` avoids downloading the file
 * until the visitor presses play.
 */
export function VideoPlayer({ src, type, poster, title }: { src: string; type: string; poster: string | null; title: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState(false);

  const start = async () => {
    setStarted(true);
    try {
      await ref.current?.play();
    } catch {
      /* autoplay restrictions: controls remain available */
    }
  };

  return (
    <div className="relative aspect-video overflow-hidden rounded-[2rem] bg-ink shadow-[0_50px_100px_-50px_rgba(0,0,0,0.6)]">
      <video
        ref={ref}
        className="absolute inset-0 h-full w-full bg-ink object-contain"
        controls={started}
        playsInline
        preload="metadata"
        poster={poster ?? undefined}
        onPlay={() => setStarted(true)}
        onError={() => setError(true)}
        aria-label={title}
        controlsList="nodownload"
      >
        <source src={src} type={type || "video/mp4"} />
        متصفحك لا يدعم تشغيل الفيديو.
      </video>
      {!started && !error && (
        <button
          type="button"
          onClick={start}
          className="group absolute inset-0 grid place-items-center bg-gradient-to-t from-black/50 via-black/10 to-transparent"
          aria-label={`تشغيل الفيديو: ${title}`}
        >
          <span className="grid size-20 place-items-center rounded-full bg-accent text-accent-ink shadow-2xl transition duration-500 ease-out-expo group-hover:scale-110 sm:size-24">
            <Play className="size-8 translate-x-[-2px] fill-current sm:size-9" />
          </span>
        </button>
      )}
      {error && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center text-paper">
          <p>تعذر تحميل الفيديو حالياً. يرجى المحاولة لاحقاً.</p>
        </div>
      )}
    </div>
  );
}
