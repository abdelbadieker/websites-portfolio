import "server-only";
// Read models for the admin dashboard. Every query runs through the SESSION
// client, so Row Level Security (is_admin()) is the final gatekeeper.
// Callers must have checked requireAdminPage()/requireAdmin() first.
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSessionClient } from "@/lib/supabase/server";
import { defaultContent, defaultSettings } from "@/lib/content/defaults";
import { conform } from "@/lib/content/merge";
import { conformSettings } from "@/lib/content/settings";
import { whatsappContactsOf } from "@/lib/whatsapp";
import type { SiteContent, SiteSettings } from "@/lib/content/types";
import { PROJECT_SELECT, toPublicProject } from "@/lib/data/site";
import { publicMediaUrl } from "@/lib/media";
import {
  LEAD_STATUSES,
  MEDIA_FOLDERS,
  type LeadActivityRow,
  type LeadRow,
  type LeadStatus,
  type MediaFolder,
  type MediaKind,
  type MediaRow,
  type ProjectImageRow,
  type ProjectRow,
  type PromoVideoRow,
  type PublicProject,
} from "@/lib/types";

type Client = SupabaseClient;

// ---------------------------------------------------------------------------
// Site config (draft / published)
// ---------------------------------------------------------------------------
export type ConfigKey = "content" | "settings";

export interface ConfigState<T> {
  draft: T;
  published: T;
  exists: boolean;
  dirty: boolean;
  updatedAt: string | null;
  publishedAt: string | null;
}

const templates = { content: defaultContent, settings: defaultSettings } as const;

export async function getConfigState(key: "content", client?: Client): Promise<ConfigState<SiteContent>>;
export async function getConfigState(key: "settings", client?: Client): Promise<ConfigState<SiteSettings>>;
export async function getConfigState(key: ConfigKey, client?: Client): Promise<ConfigState<SiteContent | SiteSettings>> {
  const c = client ?? (await createSessionClient());
  const { data, error } = await c
    .from("site_config")
    .select("key, draft, published, updated_at, published_at")
    .eq("key", key)
    .maybeSingle();
  if (error) throw error;
  const load = (raw: unknown): SiteContent | SiteSettings =>
    key === "settings" ? conformSettings(raw) : conform<SiteContent>(templates.content, raw);
  const draft = load(data?.draft ?? {});
  const published = load(data?.published ?? {});
  return {
    draft,
    published,
    exists: Boolean(data),
    dirty: JSON.stringify(draft) !== JSON.stringify(published),
    updatedAt: (data?.updated_at as string | undefined) ?? null,
    publishedAt: (data?.published_at as string | undefined) ?? null,
  };
}

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------
export type VideoStatus = "none" | "unpublished" | "published";

export interface OverviewData {
  projects: { total: number; published: number; drafts: number };
  media: { count: number; totalBytes: number };
  video: VideoStatus;
  leads: { total: number; new: number };
  recentLeads: Pick<LeadRow, "id" | "name" | "business_name" | "phone" | "status" | "created_at" | "requested_service">[];
  whatsappMissing: boolean;
  contentDirty: boolean;
  settingsDirty: boolean;
}

/** Exact file count and total size (paged, since PostgREST caps rows per request). */
async function mediaTotals(c: Client): Promise<{ count: number; totalBytes: number }> {
  const chunk = 1000;
  let totalBytes = 0;
  let count = 0;
  for (let from = 0; ; from += chunk) {
    const { data, error, count: exact } = await c
      .from("media")
      .select("size_bytes", { count: "exact" })
      .order("id")
      .range(from, from + chunk - 1);
    if (error) throw error;
    const rows = (data ?? []) as { size_bytes: number }[];
    count = exact ?? count + rows.length;
    totalBytes += rows.reduce((sum, r) => sum + Number(r.size_bytes || 0), 0);
    if (rows.length < chunk || from + chunk >= count || from > 200000) break;
  }
  return { count, totalBytes };
}

export async function getOverview(): Promise<OverviewData> {
  const c = await createSessionClient();
  const head = { count: "exact" as const, head: true };
  const [pAll, pPub, media, video, lAll, lNew, recent, content, settings] = await Promise.all([
    c.from("projects").select("id", head),
    c.from("projects").select("id", head).eq("status", "published"),
    mediaTotals(c),
    c.from("promo_video").select("video_media_id, is_published").eq("id", 1).maybeSingle(),
    c.from("leads").select("id", head),
    c.from("leads").select("id", head).eq("status", "new"),
    c
      .from("leads")
      .select("id, name, business_name, phone, status, created_at, requested_service")
      .order("created_at", { ascending: false })
      .limit(5),
    getConfigState("content", c),
    getConfigState("settings", c),
  ]);
  for (const r of [pAll, pPub, video, lAll, lNew, recent]) if (r.error) throw r.error;

  const v = video.data as Pick<PromoVideoRow, "video_media_id" | "is_published"> | null;
  const total = pAll.count ?? 0;
  const published = pPub.count ?? 0;
  return {
    projects: { total, published, drafts: Math.max(0, total - published) },
    media,
    video: !v?.video_media_id ? "none" : v.is_published ? "published" : "unpublished",
    leads: { total: lAll.count ?? 0, new: lNew.count ?? 0 },
    recentLeads: (recent.data ?? []) as OverviewData["recentLeads"],
    whatsappMissing: whatsappContactsOf(settings.published).length === 0,
    contentDirty: content.dirty,
    settingsDirty: settings.dirty,
  };
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------
export interface ProjectListItem
  extends Pick<ProjectRow, "id" | "slug" | "title" | "category" | "status" | "sort_order" | "updated_at" | "published_at"> {
  thumbUrl: string | null;
  imageCount: number;
}

export async function listProjects(): Promise<ProjectListItem[]> {
  const c = await createSessionClient();
  const { data, error } = await c
    .from("projects")
    .select(
      "id, slug, title, category, status, sort_order, updated_at, published_at, cover:media!projects_cover_media_id_fkey(bucket, path), project_images(sort_order, media:media!project_images_media_id_fkey(bucket, path))",
    )
    .order("sort_order")
    .order("created_at");
  if (error) throw error;
  type Row = ProjectListItem & {
    cover: Pick<MediaRow, "bucket" | "path"> | null;
    project_images: { sort_order: number; media: Pick<MediaRow, "bucket" | "path"> | null }[];
  };
  return ((data ?? []) as unknown as Row[]).map((r) => {
    const images = [...(r.project_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
    const thumb = r.cover ?? images.find((i) => i.media)?.media ?? null;
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      category: r.category,
      status: r.status,
      sort_order: r.sort_order,
      updated_at: r.updated_at,
      published_at: r.published_at,
      thumbUrl: thumb ? publicMediaUrl(thumb.bucket, thumb.path) : null,
      imageCount: images.length,
    };
  });
}

export interface ProjectEditorImage {
  media: MediaRow;
  caption: string;
  device: ProjectImageRow["device"];
}

export interface ProjectEditorData {
  project: ProjectRow;
  images: ProjectEditorImage[];
  cover: MediaRow | null;
}

type ProjectQueryRow = ProjectRow & {
  cover: MediaRow | null;
  project_images: Array<ProjectImageRow & { media: MediaRow | null }>;
};

export async function getProjectForEdit(id: string): Promise<ProjectEditorData | null> {
  const c = await createSessionClient();
  const { data, error } = await c.from("projects").select(PROJECT_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as ProjectQueryRow;
  const images = [...(row.project_images ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .filter((pi) => pi.media)
    .map((pi) => ({ media: pi.media as MediaRow, caption: pi.caption ?? "", device: pi.device }));
  const { cover, project_images: _images, ...project } = row;
  void _images;
  return { project: project as ProjectRow, images, cover };
}

export async function getProjectPreview(id: string): Promise<PublicProject | null> {
  const c = await createSessionClient();
  const { data, error } = await c.from("projects").select(PROJECT_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toPublicProject(data as unknown as ProjectQueryRow) : null;
}

// ---------------------------------------------------------------------------
// Media
// ---------------------------------------------------------------------------
export interface MediaFilters {
  folder?: MediaFolder | null;
  kind?: MediaKind | null;
  q?: string | null;
  page?: number;
}

export const MEDIA_PAGE_SIZE = 48;

/** Strip characters that have meaning in PostgREST filter syntax. */
export function sanitizeSearch(q: string | null | undefined): string {
  return (q ?? "").replace(/[%*,()\\"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export async function listMedia(filters: MediaFilters, client?: Client, pageSize = MEDIA_PAGE_SIZE) {
  const c = client ?? (await createSessionClient());
  const page = Math.max(1, filters.page ?? 1);
  let q = c.from("media").select("*", { count: "exact" }).order("created_at", { ascending: false });
  if (filters.folder && (MEDIA_FOLDERS as readonly string[]).includes(filters.folder)) q = q.eq("folder", filters.folder);
  if (filters.kind === "image" || filters.kind === "video") q = q.eq("kind", filters.kind);
  const search = sanitizeSearch(filters.q);
  if (search) q = q.ilike("alt", `%${search}%`);
  const from = (page - 1) * pageSize;
  const { data, error, count } = await q.range(from, from + pageSize - 1);
  if (error) throw error;
  return { items: (data ?? []) as MediaRow[], total: count ?? 0, page, pageSize };
}

export async function getMedia(id: string, client?: Client): Promise<MediaRow | null> {
  const c = client ?? (await createSessionClient());
  const { data, error } = await c.from("media").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return (data as MediaRow | null) ?? null;
}

export type MediaUsageKind =
  | "project_image"
  | "project_cover"
  | "video"
  | "poster"
  | "logo_draft"
  | "logo_published"
  | "favicon_draft"
  | "favicon_published";

export interface MediaUsage {
  kind: MediaUsageKind;
  label: string;
  href: string;
}

/** Everything that references a media item (server-side source of truth for delete/replace). */
export async function getMediaUsage(media: Pick<MediaRow, "id" | "bucket" | "path">, client?: Client): Promise<MediaUsage[]> {
  const c = client ?? (await createSessionClient());
  const [imgs, covers, video, settings] = await Promise.all([
    c.from("project_images").select("project_id, projects(id, title)").eq("media_id", media.id),
    c.from("projects").select("id, title").eq("cover_media_id", media.id),
    c.from("promo_video").select("video_media_id, poster_media_id").eq("id", 1).maybeSingle(),
    c.from("site_config").select("draft, published").eq("key", "settings").maybeSingle(),
  ]);
  for (const r of [imgs, covers, video, settings]) if (r.error) throw r.error;

  const usage: MediaUsage[] = [];
  for (const row of (imgs.data ?? []) as unknown as { project_id: string; projects: { id: string; title: string } | null }[]) {
    usage.push({
      kind: "project_image",
      label: `صورة في مشروع «${row.projects?.title ?? "مشروع"}»`,
      href: `/admin/projects/${row.project_id}`,
    });
  }
  for (const p of (covers.data ?? []) as { id: string; title: string }[]) {
    usage.push({ kind: "project_cover", label: `غلاف مشروع «${p.title}»`, href: `/admin/projects/${p.id}` });
  }
  const v = video.data as Pick<PromoVideoRow, "video_media_id" | "poster_media_id"> | null;
  if (v?.video_media_id === media.id) usage.push({ kind: "video", label: "الفيديو التعريفي", href: "/admin/video" });
  if (v?.poster_media_id === media.id) usage.push({ kind: "poster", label: "صورة غلاف الفيديو التعريفي", href: "/admin/video" });

  const url = publicMediaUrl(media.bucket, media.path);
  const s = settings.data as { draft: Record<string, unknown> | null; published: Record<string, unknown> | null } | null;
  if (s) {
    if (s.draft?.logoUrl === url) usage.push({ kind: "logo_draft", label: "شعار الموقع (مسودة الإعدادات)", href: "/admin/settings" });
    if (s.published?.logoUrl === url) usage.push({ kind: "logo_published", label: "شعار الموقع (منشور)", href: "/admin/settings" });
    if (s.draft?.faviconUrl === url) usage.push({ kind: "favicon_draft", label: "أيقونة الموقع (مسودة الإعدادات)", href: "/admin/settings" });
    if (s.published?.faviconUrl === url) usage.push({ kind: "favicon_published", label: "أيقونة الموقع (منشورة)", href: "/admin/settings" });
  }
  return usage;
}

// ---------------------------------------------------------------------------
// Promo video
// ---------------------------------------------------------------------------
export interface VideoAdminData {
  row: PromoVideoRow | null;
  video: MediaRow | null;
  poster: MediaRow | null;
}

const VIDEO_SELECT =
  "*, video:media!promo_video_video_media_id_fkey(*), poster:media!promo_video_poster_media_id_fkey(*)";

export async function getVideoAdmin(): Promise<VideoAdminData> {
  const c = await createSessionClient();
  const { data, error } = await c.from("promo_video").select(VIDEO_SELECT).eq("id", 1).maybeSingle();
  if (error) throw error;
  if (!data) return { row: null, video: null, poster: null };
  const { video, poster, ...row } = data as PromoVideoRow & { video: MediaRow | null; poster: MediaRow | null };
  return { row: row as PromoVideoRow, video: video ?? null, poster: poster ?? null };
}

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------
export interface LeadFilters {
  status?: LeadStatus | null;
  q?: string | null;
  page?: number;
}

export const LEADS_PAGE_SIZE = 50;

export function parseLeadFilters(sp: Record<string, string | string[] | undefined>): LeadFilters {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const status = one(sp.status);
  const page = Number(one(sp.page) ?? 1);
  return {
    status: status && (LEAD_STATUSES as readonly string[]).includes(status) ? (status as LeadStatus) : null,
    q: one(sp.q),
    page: Number.isFinite(page) && page > 0 ? Math.floor(page) : 1,
  };
}

/** PostgREST `or` filter for the inbox search (name / business / phone), or null. */
export function leadSearchFilter(q: string | null | undefined): string | null {
  const search = sanitizeSearch(q);
  if (!search) return null;
  const pattern = `%${search}%`;
  return `name.ilike.${pattern},business_name.ilike.${pattern},phone.ilike.${pattern}`;
}

export async function listLeads(f: LeadFilters) {
  const c = await createSessionClient();
  const page = Math.max(1, f.page ?? 1);
  const from = (page - 1) * LEADS_PAGE_SIZE;
  const head = { count: "exact" as const, head: true };
  let query = c.from("leads").select("*", { count: "exact" }).order("created_at", { ascending: false });
  if (f.status) query = query.eq("status", f.status);
  const search = leadSearchFilter(f.q);
  if (search) query = query.or(search);
  const [list, all, ...perStatus] = await Promise.all([
    query.range(from, from + LEADS_PAGE_SIZE - 1),
    c.from("leads").select("id", head),
    ...LEAD_STATUSES.map((s) => c.from("leads").select("id", head).eq("status", s)),
  ]);
  if (list.error) throw list.error;
  const counts = Object.fromEntries(LEAD_STATUSES.map((s, i) => [s, perStatus[i]?.count ?? 0])) as Record<LeadStatus, number>;
  return {
    items: (list.data ?? []) as LeadRow[],
    total: list.count ?? 0,
    allCount: all.count ?? 0,
    counts,
    page,
    pageSize: LEADS_PAGE_SIZE,
  };
}

export const LEADS_EXPORT_LIMIT = 10000;

/** Every lead matching the inbox filters (for CSV export), newest first. */
export async function listLeadsForExport(f: LeadFilters): Promise<LeadRow[]> {
  const c = await createSessionClient();
  const search = leadSearchFilter(f.q);
  const chunk = 1000; // PostgREST caps rows per request
  const out: LeadRow[] = [];
  for (let from = 0; from < LEADS_EXPORT_LIMIT; from += chunk) {
    let query = c.from("leads").select("*").order("created_at", { ascending: false }).order("id");
    if (f.status) query = query.eq("status", f.status);
    if (search) query = query.or(search);
    const { data, error } = await query.range(from, from + chunk - 1);
    if (error) throw error;
    const rows = (data ?? []) as LeadRow[];
    out.push(...rows);
    if (rows.length < chunk) break;
  }
  return out;
}

export async function getLead(id: string) {
  const c = await createSessionClient();
  const [lead, activity] = await Promise.all([
    c.from("leads").select("*").eq("id", id).maybeSingle(),
    c.from("lead_activity").select("*").eq("lead_id", id).order("created_at", { ascending: false }).limit(200),
  ]);
  if (lead.error) throw lead.error;
  if (activity.error) throw activity.error;
  if (!lead.data) return null;
  return { lead: lead.data as LeadRow, activity: (activity.data ?? []) as LeadActivityRow[] };
}
