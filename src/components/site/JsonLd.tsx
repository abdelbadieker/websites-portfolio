import type { SiteData } from "@/lib/types";

/** Organization structured data for search engines (only real, configured fields). */
export function JsonLd({ data }: { data: SiteData }) {
  const { settings, content } = data;
  const base = process.env.NEXT_PUBLIC_SITE_URL || undefined;
  const sameAs = Object.values(settings.socials).filter((u) => /^https?:\/\//.test(u));
  const json = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: settings.brandName,
    description: content.seo.description,
    url: base,
    areaServed: { "@type": "Country", name: "Algeria" },
    ...(settings.email ? { email: settings.email } : {}),
    ...(settings.phone ? { telephone: settings.phone } : {}),
    ...(settings.logoUrl ? { logo: settings.logoUrl } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json).replace(/</g, "\u003c") }} />;
}
