import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth";
import { getProjectForEdit } from "@/lib/data/admin";
import { ProjectForm } from "@/components/admin/ProjectForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "تعديل مشروع" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const data = await getProjectForEdit(id);
  if (!data) notFound();
  const { project, images } = data;

  return (
    <ProjectForm
      key={project.id}
      status={project.status}
      initial={{
        id: project.id,
        title: project.title,
        slug: project.slug,
        category: project.category,
        summary: project.summary ?? "",
        description: project.description ?? "",
        features: Array.isArray(project.features) ? project.features.map((f) => ({ title: f.title ?? "", description: f.description ?? "" })) : [],
        technologies: project.technologies ?? [],
        liveUrl: project.live_url ?? "",
        coverId: project.cover_media_id && images.some((i) => i.media.id === project.cover_media_id) ? project.cover_media_id : (images[0]?.media.id ?? null),
        images: images.map((i) => ({ media: i.media, caption: i.caption, device: i.device })),
      }}
    />
  );
}
