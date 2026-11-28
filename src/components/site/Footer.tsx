import { Mail, MapPin, Phone } from "lucide-react";
import type { SiteData } from "@/lib/types";
import { whatsappOptions } from "@/lib/whatsapp";
import { NAV } from "./nav";
import { SocialLinks } from "./SocialLinks";
import { WhatsAppIcon } from "./icons";

export function Footer({ data }: { data: SiteData }) {
  const { settings, content } = data;
  const wa = whatsappOptions(settings, "floating");
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink text-paper">
      <div className="container-x grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:py-20">
        <div>
          <p className="font-display text-3xl">{settings.brandName}</p>
          <p className="mt-2 text-muted-on-ink">{settings.brandTagline}</p>
          <p className="mt-6 max-w-sm leading-8 text-muted-on-ink">{content.footer.tagline}</p>
          <SocialLinks socials={settings.socials} tone="dark" className="mt-8" />
        </div>

        <nav aria-label="روابط التذييل">
          <p className="mb-4 text-sm text-muted-on-ink">الأقسام</p>
          <ul className="grid gap-2.5">
            {NAV.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="text-paper/85 transition hover:text-paper">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="mb-4 text-sm text-muted-on-ink">تواصل</p>
          <ul className="grid gap-3 text-paper/85">
            {wa.map((o) => (
              <li key={o.number}>
                <a href={o.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 hover:text-paper">
                  <WhatsAppIcon className="size-4" />
                  <span>{wa.length > 1 ? o.label : "واتساب"}</span>
                  <span className="ltr text-paper/60">{o.display}</span>
                </a>
              </li>
            ))}
            {settings.email && (
              <li>
                <a href={`mailto:${settings.email}`} className="inline-flex items-center gap-2.5 hover:text-paper">
                  <Mail className="size-4" /> <span className="ltr">{settings.email}</span>
                </a>
              </li>
            )}
            {settings.phone && (
              <li>
                <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-2.5 hover:text-paper">
                  <Phone className="size-4" /> <span className="ltr">{settings.phone}</span>
                </a>
              </li>
            )}
            {settings.location && (
              <li className="inline-flex items-center gap-2.5">
                <MapPin className="size-4" /> {settings.location}
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-line-on-ink">
        <div className="container-x flex flex-col gap-2 py-6 text-sm text-muted-on-ink sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <span className="ltr">{year}</span> {settings.brandName}. {settings.footerText}
          </p>
          <p>{content.footer.note}</p>
        </div>
      </div>
    </footer>
  );
}
