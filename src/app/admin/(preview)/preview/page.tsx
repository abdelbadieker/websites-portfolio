import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth";
import { getDraftSiteData } from "@/lib/data/site";
import { getConfigState } from "@/lib/data/admin";
import { createSessionClient } from "@/lib/supabase/server";
import { SiteShell } from "@/components/site/SiteShell";
import { HomePage } from "@/components/site/HomePage";
import { SitePreviewBanner } from "@/components/admin/PreviewBanner";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "معاينة الموقع", robots: { index: false, follow: false, nocache: true } };

export default async function PreviewPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await requireAdminPage();
  const sp = await searchParams;
  const drafts = sp.drafts === "1";
  const video = sp.video === "1";
  const client = await createSessionClient();
  const [data, content, settings] = await Promise.all([
    getDraftSiteData({ includeDraftProjects: drafts, includeUnpublishedVideo: video }),
    getConfigState("content", client),
    getConfigState("settings", client),
  ]);

  return (
    <>
      <SitePreviewBanner
        drafts={drafts}
        video={video}
        contentDirty={content.dirty}
        settingsDirty={settings.dirty}
        canPublishSettings={admin.role === "owner" || admin.role === "admin"}
      />
      <SiteShell data={data} preview>
        <HomePage data={data} />
      </SiteShell>
    </>
  );
}
