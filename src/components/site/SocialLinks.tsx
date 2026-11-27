import type { SiteSettings } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import { BehanceIcon, FacebookIcon, InstagramIcon, LinkedInIcon, TikTokIcon, YouTubeIcon } from "./icons";

const ITEMS = [
  { key: "instagram", label: "إنستغرام", Icon: InstagramIcon },
  { key: "facebook", label: "فيسبوك", Icon: FacebookIcon },
  { key: "tiktok", label: "تيك توك", Icon: TikTokIcon },
  { key: "linkedin", label: "لينكدإن", Icon: LinkedInIcon },
  { key: "behance", label: "بيهانس", Icon: BehanceIcon },
  { key: "youtube", label: "يوتيوب", Icon: YouTubeIcon },
] as const;

const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : null);

export function SocialLinks({
  socials,
  tone = "light",
  className,
}: {
  socials: SiteSettings["socials"];
  tone?: "light" | "dark";
  className?: string;
}) {
  const links = ITEMS.map((i) => ({ ...i, url: safeUrl(socials[i.key] ?? "") })).filter((i) => i.url);
  if (links.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)}>
      {links.map(({ key, label, Icon, url }) => (
        <li key={key}>
          <a
            href={url!}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            className={cn(
              "grid size-11 place-items-center rounded-full border transition",
              tone === "dark" ? "border-line-on-ink hover:bg-white/10" : "border-line hover:bg-paper-2",
            )}
          >
            <Icon className="size-[18px]" />
          </a>
        </li>
      ))}
    </ul>
  );
}
