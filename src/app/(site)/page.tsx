import type { Metadata } from "next";
import { getPublishedSiteData } from "@/lib/data/site";
import { HomePage } from "@/components/site/HomePage";
import { SiteShell } from "@/components/site/SiteShell";
import { JsonLd } from "@/components/site/JsonLd";

// ISR: cached, refreshed every 5 minutes and immediately after any admin publish (revalidateSite()).
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { content, settings } = await getPublishedSiteData();
  const cover = (await getPublishedSiteData()).projects[0]?.cover?.url;
  return {
    title: content.seo.title,
    description: content.seo.description,
    keywords: content.seo.keywords,
    alternates: { canonical: "/" },
    icons: settings.faviconUrl ? { icon: settings.faviconUrl } : undefined,
    openGraph: {
      type: "website",
      locale: "ar_DZ",
      siteName: settings.brandName,
      title: content.seo.title,
      description: content.seo.description,
      images: cover ? [{ url: cover }] : undefined,
    },
    twitter: { card: "summary_large_image", title: content.seo.title, description: content.seo.description },
  };
}

export default async function Page() {
  const data = await getPublishedSiteData();
  return (
    <SiteShell data={data}>
      <JsonLd data={data} />
      <HomePage data={data} />
    </SiteShell>
  );
}
