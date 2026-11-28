import Image from "next/image";
import { cn } from "@/lib/utils";
import type { PublicImage } from "@/lib/types";
import { WhatsAppIcon } from "./icons";
import { WhatsAppCta } from "./WhatsAppCta";
import type { WhatsAppOption } from "@/lib/whatsapp";

/* ------------------------------------------------------------------ */
/* Section heading: numbered eyebrow, display title, muted subtitle    */
/* ------------------------------------------------------------------ */
export function SectionHeading({
  index,
  eyebrow,
  title,
  subtitle,
  tone = "light",
  align = "start",
  className,
  titleClassName,
}: {
  index?: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  tone?: "light" | "dark";
  align?: "start" | "center";
  className?: string;
  titleClassName?: string;
}) {
  const dark = tone === "dark";
  return (
    <header className={cn("max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      <p
        className={cn(
          "mb-5 flex items-center gap-3 text-sm font-medium",
          align === "center" && "justify-center",
          dark ? "text-muted-on-ink" : "text-muted",
        )}
      >
        {index && <span className="font-display text-accent ltr">{index}</span>}
        <span className={cn("h-px w-8", dark ? "bg-line-on-ink" : "bg-line")} />
        <span>{eyebrow}</span>
      </p>
      <h2 className={cn("font-display text-[2rem] leading-[1.25] sm:text-5xl sm:leading-[1.2]", titleClassName)}>{title}</h2>
      {subtitle && (
        <p className={cn("mt-5 text-lg leading-8", dark ? "text-muted-on-ink" : "text-muted")}>{subtitle}</p>
      )}
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */
type BtnVariant = "accent" | "ink" | "ghost" | "outline-light" | "paper";

const variants: Record<BtnVariant, string> = {
  accent: "bg-accent text-accent-ink hover:brightness-[1.06] shadow-[0_10px_30px_-12px_var(--accent)]",
  ink: "bg-ink text-paper hover:bg-ink-2",
  paper: "bg-paper text-ink hover:bg-paper-2",
  ghost: "text-ink hover:bg-paper-2 border border-line",
  "outline-light": "border border-line-on-ink text-paper hover:bg-white/5",
};

export function ButtonLink({
  href,
  children,
  variant = "ink",
  className,
  external,
  size = "md",
  ...rest
}: {
  href: string;
  children: React.ReactNode;
  variant?: BtnVariant;
  className?: string;
  external?: boolean;
  size?: "md" | "lg";
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cn(
        "inline-flex items-center justify-center gap-2.5 rounded-full font-medium transition duration-300 ease-out-expo active:scale-[0.98]",
        size === "lg" ? "h-14 px-7 text-base" : "h-12 px-6 text-[0.95rem]",
        variants[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </a>
  );
}

export const buttonClass = (variant: BtnVariant = "ink", size: "md" | "lg" = "md", className?: string) =>
  cn(
    "inline-flex items-center justify-center gap-2.5 rounded-full font-medium transition duration-300 ease-out-expo active:scale-[0.98]",
    size === "lg" ? "h-14 px-7 text-base" : "h-12 px-6 text-[0.95rem]",
    variants[variant],
    className,
  );

/**
 * WhatsApp CTA. One number → direct link; several → chooser; none yet →
 * scrolls to the inquiry form.
 */
export function WhatsAppButton({
  options,
  label,
  variant = "accent",
  size = "md",
  className,
  placement,
}: {
  options: WhatsAppOption[];
  label: string;
  variant?: BtnVariant;
  size?: "md" | "lg";
  className?: string;
  placement: string;
}) {
  return (
    <WhatsAppCta options={options} placement={placement} className={buttonClass(variant, size, className)}>
      <WhatsAppIcon className="size-5" />
      <span>{label}</span>
    </WhatsAppCta>
  );
}

/* ------------------------------------------------------------------ */
/* Device frames for real screenshots                                  */
/* ------------------------------------------------------------------ */
export function BrowserFrame({
  image,
  host,
  className,
  priority,
  sizes = "(min-width: 1024px) 60vw, 100vw",
  tone = "light",
  aspect = "16/10",
}: {
  image: PublicImage | null;
  host?: string | null;
  className?: string;
  priority?: boolean;
  sizes?: string;
  tone?: "light" | "dark";
  aspect?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[14px] border shadow-[0_40px_80px_-40px_rgba(0,0,0,0.45)]",
        tone === "dark" ? "border-white/10 bg-ink-2" : "border-line bg-white",
        className,
      )}
    >
      <div
        className={cn(
          "flex h-9 items-center gap-3 border-b px-3.5",
          tone === "dark" ? "border-white/10 bg-ink-3/60" : "border-line bg-paper-2",
        )}
        dir="ltr"
      >
        <span className="flex gap-1.5">
          <i className="size-2.5 rounded-full bg-[#ff5f57]" />
          <i className="size-2.5 rounded-full bg-[#febc2e]" />
          <i className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
        {host && (
          <span
            className={cn(
              "mx-auto max-w-[60%] truncate rounded-md px-3 py-0.5 text-[11px]",
              tone === "dark" ? "bg-white/5 text-muted-on-ink" : "bg-white text-muted",
            )}
          >
            {host}
          </span>
        )}
      </div>
      <div className="relative w-full overflow-hidden bg-paper-2" style={{ aspectRatio: aspect }}>
        {image ? (
          <Image
            src={image.url}
            alt={image.alt}
            fill
            sizes={sizes}
            preload={priority}
            className="object-cover object-top"
          />
        ) : (
          <div className="grain absolute inset-0 opacity-60" />
        )}
      </div>
    </div>
  );
}

export function PhoneFrame({
  image,
  className,
  sizes = "(min-width: 1024px) 18vw, 40vw",
  priority,
}: {
  image: PublicImage | null;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative rounded-[2.2rem] border border-black/80 bg-ink p-[7px] shadow-[0_40px_70px_-30px_rgba(0,0,0,0.55)]",
        className,
      )}
    >
      <div className="relative aspect-[9/19.5] overflow-hidden rounded-[1.75rem] bg-paper-2">
        {image ? (
          <Image src={image.url} alt={image.alt} fill sizes={sizes} preload={priority} className="object-cover object-top" />
        ) : (
          <div className="grain absolute inset-0 opacity-60" />
        )}
        <span className="absolute left-1/2 top-2 h-[18px] w-[34%] -translate-x-1/2 rounded-full bg-ink" />
      </div>
    </div>
  );
}

export function Pill({ children, tone = "light", className }: { children: React.ReactNode; tone?: "light" | "dark"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-[0.8rem] leading-6",
        tone === "dark" ? "border-line-on-ink text-muted-on-ink" : "border-line text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}
