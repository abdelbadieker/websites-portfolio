import type { SiteContent, SiteSettings } from "./content/types";

// ---------------------------------------------------------------------------
// Database rows (mirror supabase/migrations/0001_init.sql)
// ---------------------------------------------------------------------------
export const PROJECT_CATEGORIES = [
  "ecommerce",
  "restaurant",
  "services",
  "business",
  "real-estate",
  "booking",
  "landing",
  "portfolio",
  "education",
  "brand-identity",
  "other",
] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  ecommerce: "متجر إلكتروني",
  restaurant: "مطاعم ومقاهٍ",
  services: "خدمات",
  business: "موقع شركة",
  "real-estate": "عقارات",
  booking: "حجوزات",
  landing: "صفحة هبوط",
  portfolio: "معرض أعمال",
  education: "تعليم",
  "brand-identity": "هوية بصرية",
  other: "أخرى",
};

export const MEDIA_FOLDERS = ["general", "projects", "branding", "site", "video", "thumbnails"] as const;
export type MediaFolder = (typeof MEDIA_FOLDERS)[number];
export type MediaBucket = "images" | "videos";
export type MediaKind = "image" | "video";

export interface MediaRow {
  id: string;
  bucket: MediaBucket;
  path: string;
  kind: MediaKind;
  mime_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  alt: string | null;
  folder: MediaFolder;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectFeature {
  title: string;
  description: string;
}

export type ProjectStatus = "draft" | "published";

export interface ProjectRow {
  id: string;
  slug: string;
  title: string;
  category: ProjectCategory;
  summary: string | null;
  description: string | null;
  features: ProjectFeature[];
  technologies: string[];
  live_url: string | null;
  cover_media_id: string | null;
  status: ProjectStatus;
  sort_order: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type ImageDevice = "desktop" | "mobile" | "other";

export interface ProjectImageRow {
  id: string;
  project_id: string;
  media_id: string;
  caption: string | null;
  device: ImageDevice;
  sort_order: number;
  created_at: string;
}

export interface PromoVideoRow {
  id: 1;
  video_media_id: string | null;
  poster_media_id: string | null;
  title: string | null;
  description: string | null;
  is_published: boolean;
  published_at: string | null;
  updated_at: string;
  updated_by: string | null;
}

export const LEAD_STATUSES = ["new", "contacted", "interested", "negotiation", "won", "lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "جديد",
  contacted: "تم التواصل",
  interested: "مهتم",
  negotiation: "تفاوض",
  won: "تم الاتفاق",
  lost: "لم يتم",
};

export interface LeadRow {
  id: string;
  name: string;
  business_name: string | null;
  phone: string;
  email: string | null;
  business_category: string | null;
  requested_service: string | null;
  message: string | null;
  status: LeadStatus;
  notes: string | null;
  source: string;
  ref: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  external_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadActivityRow {
  id: string;
  lead_id: string;
  type: "note" | "status";
  body: string | null;
  from_status: LeadStatus | null;
  to_status: LeadStatus | null;
  created_by: string | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Shapes consumed by the public website (and the admin preview)
// ---------------------------------------------------------------------------
export interface PublicImage {
  id: string;
  url: string;
  width: number | null;
  height: number | null;
  alt: string;
  caption: string | null;
  device: ImageDevice;
}

export interface PublicProject {
  id: string;
  slug: string;
  title: string;
  category: ProjectCategory;
  categoryLabel: string;
  summary: string;
  description: string;
  features: ProjectFeature[];
  technologies: string[];
  liveUrl: string | null;
  status: ProjectStatus;
  cover: PublicImage | null;
  images: PublicImage[];
}

export interface PublicVideo {
  url: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  posterUrl: string | null;
  title: string | null;
  description: string | null;
}

export interface SiteData {
  content: SiteContent;
  settings: SiteSettings;
  projects: PublicProject[];
  video: PublicVideo | null;
  mode: "published" | "draft";
}
