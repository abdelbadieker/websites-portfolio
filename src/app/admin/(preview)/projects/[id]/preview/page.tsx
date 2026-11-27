import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth";
import { getDraftSiteData } from "@/lib/data/site";
import { getProjectPreview } from "@/lib/data/admin";
import { SiteShell } from "@/components/site/SiteShell";
import { ProjectDetail } from "@/components/site/ProjectDetail";
import { ProjectPreviewBanner } from "@/components/admin/PreviewBanner";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "معاينة مشروع", robots: { index: false, follow: false, nocache: true } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ProjectPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [project, data] = await Promise.all([getProjectPreview(id), getDraftSiteData({ includeDraftProjects: true })]);
  if (!project) notFound();

  return (
    <>
      <ProjectPreviewBanner id={project.id} status={project.status} />
      <SiteShell data={data} preview>
        <ProjectDetail project={project} settings={data.settings} />
      </SiteShell>
    </>
  );
}
