import { ArrowUpLeft, Mail, MapPin, Phone } from "lucide-react";
import type { SiteData } from "@/lib/types";
import { whatsappLink } from "@/lib/whatsapp";
import { SectionHeading } from "../primitives";
import { SocialLinks } from "../SocialLinks";
import { WhatsAppIcon } from "../icons";
import { ContactForm } from "./ContactForm";

export function Contact({ data }: { data: SiteData }) {
  const { contact } = data.content;
  const { settings } = data;
  const wa = whatsappLink(settings, "contact");

  return (
    <section id="contact" className="py-24 sm:py-32" aria-labelledby="contact-title">
      <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
        <div>
          <SectionHeading index="09" eyebrow={contact.eyebrow} title={contact.title} subtitle={contact.subtitle} />

          {wa ? (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              data-cta="whatsapp-contact"
              className="group mt-10 flex items-center justify-between gap-4 rounded-[1.75rem] bg-[#25D366] p-6 text-white transition hover:brightness-105"
            >
              <span className="flex items-center gap-4">
                <span className="grid size-14 place-items-center rounded-full bg-white/20">
                  <WhatsAppIcon className="size-7" />
                </span>
                <span>
                  <span className="block font-display text-xl">راسلنا على واتساب</span>
                  <span className="block text-sm opacity-90">الطريقة الأسرع للتواصل معنا</span>
                </span>
              </span>
              <ArrowUpLeft className="size-6 transition group-hover:-translate-x-1 group-hover:-translate-y-1" />
            </a>
          ) : (
            <p className="mt-10 rounded-2xl border border-dashed border-line p-5 text-sm text-muted">
              أرسل طلبك عبر النموذج وسنتواصل معك في أقرب وقت.
            </p>
          )}

          <ul className="mt-6 grid gap-3">
            {settings.email && (
              <li>
                <a href={`mailto:${settings.email}`} className="flex items-center gap-3 rounded-2xl border border-line px-5 py-4 transition hover:bg-paper-2">
                  <Mail className="size-5 text-muted" />
                  <span className="ltr">{settings.email}</span>
                </a>
              </li>
            )}
            {settings.phone && (
              <li>
                <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 rounded-2xl border border-line px-5 py-4 transition hover:bg-paper-2">
                  <Phone className="size-5 text-muted" />
                  <span className="ltr">{settings.phone}</span>
                </a>
              </li>
            )}
            {settings.location && (
              <li className="flex items-center gap-3 px-5 py-2 text-muted">
                <MapPin className="size-5" />
                {settings.location}
              </li>
            )}
          </ul>
          <SocialLinks socials={settings.socials} className="mt-6" />
        </div>

        <ContactForm copy={contact} />
      </div>
    </section>
  );
}
