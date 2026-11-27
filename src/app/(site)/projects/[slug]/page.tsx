import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedProject, getPublishedSiteData } from "@/lib/data/site";
import { ProjectDetail } from "@/components/site/ProjectDetail";
import { SiteShell } from "@/components/site/SiteShell";

export const revalidate = 300;

export async function generateStaticParams() {
  const { projects } = await getPublishedSiteData();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [project, data] = await Promise.all([getPublishedProject(slug), getPublishedSiteData()]);
  if (!project) return { title: "غير موجود" };
  const title = `${project.title} — ${data.settings.brandName}`;
  return {
    title,
    description: project.summary || data.content.seo.description,
    alternates: { canonical: `/projects/${project.slug}` },
    icons: data.settings.faviconUrl ? { icon: data.settings.faviconUrl } : undefined,
    openGraph: { title, description: project.summary, images: project.cover ? [{ url: project.cover.url }] : undefined, locale: "ar_DZ" },
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [project, data] = await Promise.all([getPublishedProject(slug), getPublishedSiteData()]);
  if (!project) notFound();
  return (
    <SiteShell data={data}>
      <ProjectDetail project={project} settings={data.settings} />
    </SiteShell>
  );
}
