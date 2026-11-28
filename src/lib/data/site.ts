import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createPublicClient } from "@/lib/supabase/public";
import { createSessionClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { defaultContent, defaultSettings } from "@/lib/content/defaults";
import { conform } from "@/lib/content/merge";
import { conformSettings } from "@/lib/content/settings";
import type { SiteContent, SiteSettings } from "@/lib/content/types";
import { toPublicImage, publicMediaUrl } from "@/lib/media";
import {
  CATEGORY_LABELS,
  type MediaRow,
  type ProjectImageRow,
  type ProjectRow,
  type PromoVideoRow,
  type PublicProject,
  type PublicVideo,
  type SiteData,
} from "@/lib/types";

export const PROJECT_SELECT =
  "*, cover:media!projects_cover_media_id_fkey(*), project_images(*, media:media!project_images_media_id_fkey(*))";

type ProjectQueryRow = ProjectRow & {
  cover: MediaRow | null;
  project_images: Array<ProjectImageRow & { media: MediaRow | null }>;
};

export function toPublicProject(row: ProjectQueryRow): PublicProject {
  const images = [...(row.project_images ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .filter((pi) => pi.media)
    .map((pi) => toPublicImage(pi.media as MediaRow, { caption: pi.caption, device: pi.device, fallbackAlt: row.title }));
  const cover = row.cover
    ? toPublicImage(row.cover, { fallbackAlt: row.title })
    : (images.find((i) => i.device === "desktop") ?? images[0] ?? null);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    categoryLabel: CATEGORY_LABELS[row.category] ?? row.category,
    summary: row.summary ?? "",
    description: row.description ?? "",
    features: Array.isArray(row.features) ? row.features : [],
    technologies: row.technologies ?? [],
    liveUrl: row.live_url,
    status: row.status,
    cover,
    images,
  };
}

async function loadConfig(client: SupabaseClient, column: "published" | "draft") {
  const { data, error } = await client.from("site_config").select(`key, ${column}`);
  if (error) throw error;
  const byKey = new Map((data ?? []).map((r: Record<string, unknown>) => [r.key as string, r[column]]));
  const content = conform<SiteContent>(defaultContent, byKey.get("content") ?? {});
  const settings: SiteSettings = conformSettings(byKey.get("settings") ?? {});
  return { content, settings };
}

async function loadProjects(client: SupabaseClient, includeDrafts: boolean) {
  let q = client.from("projects").select(PROJECT_SELECT).order("sort_order").order("created_at");
  if (!includeDrafts) q = q.eq("status", "published");
  const { data, error } = await q;
  if (error) throw error;
  return ((data ?? []) as ProjectQueryRow[]).map(toPublicProject);
}

const VIDEO_SELECT =
  "*, video:media!promo_video_video_media_id_fkey(*), poster:media!promo_video_poster_media_id_fkey(*)";

async function loadVideo(client: SupabaseClient, requirePublished: boolean): Promise<PublicVideo | null> {
  const { data, error } = await client.from("promo_video").select(VIDEO_SELECT).eq("id", 1).maybeSingle();
  if (error) throw error;
  const row = data as (PromoVideoRow & { video: MediaRow | null; poster: MediaRow | null }) | null;
  if (!row || !row.video) return null;
  if (requirePublished && !row.is_published) return null;
  return {
    url: publicMediaUrl(row.video.bucket, row.video.path),
    mimeType: row.video.mime_type,
    width: row.video.width,
    height: row.video.height,
    posterUrl: row.poster ? publicMediaUrl(row.poster.bucket, row.poster.path) : null,
    title: row.title,
    description: row.description,
  };
}

const fallback = (mode: SiteData["mode"]): SiteData => ({
  content: defaultContent,
  settings: defaultSettings,
  projects: [],
  video: null,
  mode,
});

/** Published data for visitors (anon client → RLS guarantees published-only). */
export const getPublishedSiteData = cache(async (): Promise<SiteData> => {
  if (!isSupabaseConfigured()) return fallback("published");
  try {
    const client = createPublicClient();
    const [config, projects, video] = await Promise.all([
      loadConfig(client, "published"),
      loadProjects(client, false),
      loadVideo(client, true),
    ]);
    return { ...config, projects, video, mode: "published" };
  } catch (err) {
    console.error("[site] failed to load published data", err);
    // In production, fail the render instead of caching an empty page: ISR then
    // keeps serving the last good version, and a build stops rather than
    // shipping a homepage without projects. Dev keeps the friendly fallback.
    if (process.env.NODE_ENV === "production") throw err;
    return fallback("published");
  }
});

/**
 * Draft data for the admin preview: draft content/settings, and optionally
 * draft projects and an unpublished video. Caller must have verified admin.
 */
export async function getDraftSiteData(opts: { includeDraftProjects?: boolean; includeUnpublishedVideo?: boolean } = {}) {
  const client = await createSessionClient();
  const [config, projects, video] = await Promise.all([
    loadConfig(client, "draft"),
    loadProjects(client, Boolean(opts.includeDraftProjects)),
    loadVideo(client, !opts.includeUnpublishedVideo),
  ]);
  return { ...config, projects, video, mode: "draft" } satisfies SiteData;
}

export const getPublishedProject = cache(async (slug: string): Promise<PublicProject | null> => {
  if (!isSupabaseConfigured()) return null;
  const { data, error } = await createPublicClient()
    .from("projects")
    .select(PROJECT_SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error || !data) return null;
  return toPublicProject(data as ProjectQueryRow);
});
