import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth";
import { getVideoAdmin } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/ui";
import { VideoManager } from "@/components/admin/VideoManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "إدارة الفيديو التعريفي" };

export default async function VideoPage() {
  await requireAdminPage();
  const { row, video, poster } = await getVideoAdmin();

  return (
    <>
      <PageHeader
        title="إدارة الفيديو التعريفي"
        description="الفيديو الذي يظهر في الواجهة الرئيسية (أعلى الصفحة الأولى) فور نشره. يُرفع الملف مباشرة إلى التخزين ولا يُحفظ في قاعدة البيانات."
      />
      <VideoManager
        initial={{
          video,
          poster,
          title: row?.title ?? "",
          description: row?.description ?? "",
          isPublished: Boolean(row?.is_published && video),
          publishedAt: row?.published_at ?? null,
          updatedAt: row?.updated_at ?? null,
        }}
      />
    </>
  );
}
