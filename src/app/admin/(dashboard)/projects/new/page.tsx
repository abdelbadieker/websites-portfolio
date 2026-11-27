import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth";
import { ProjectForm } from "@/components/admin/ProjectForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مشروع جديد" };

export default async function NewProjectPage() {
  await requireAdminPage();
  return (
    <ProjectForm
      status={null}
      initial={{
        id: null,
        title: "",
        slug: "",
        category: "business",
        summary: "",
        description: "",
        features: [],
        technologies: [],
        liveUrl: "",
        coverId: null,
        images: [],
      }}
    />
  );
}
