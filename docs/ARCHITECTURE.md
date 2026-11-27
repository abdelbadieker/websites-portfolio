# Architecture

## Overview

```mermaid
flowchart LR
  V[Visitor] -->|HTML (ISR)| N[Next.js on Vercel]
  A[Admin] -->|/admin (dynamic)| N
  N -->|anon key + RLS| DB[(Supabase Postgres)]
  N -->|session cookie + RLS| DB
  N -->|secret key, server only| ST[(Supabase Storage)]
  A -->|signed upload URL, direct PUT| ST
  V -->|images & video, CDN| ST
  O[Outreach pipeline] -->|Bearer token| API[/api/integrations/leads/]
  API --> DB
```

| Concern | Where |
| --- | --- |
| Public website | `src/app/(site)`, `src/components/site` |
| Admin dashboard | `src/app/admin`, `src/components/admin`, `src/lib/actions/admin` |
| Backend logic | Server Actions (`src/lib/actions`) + route handlers (`src/app/api`) |
| Media storage | `src/lib/storage` (provider interface) — Supabase Storage today |
| Project data | `projects`, `project_images`, `media` tables |
| Lead data | `leads`, `lead_activity` tables (admin-only) |
| Settings & copy | `site_config` (`content`, `settings`) with `draft` and `published` JSON |

## Data model (`supabase/migrations/0001_init.sql`)

- **admin_users** `(user_id → auth.users, role owner|admin|editor)` — the only source of admin rights. `is_admin()` / `admin_role()` are `security definer` helpers used by RLS.
- **media** — one row per stored file: `bucket`, `path`, `kind`, `mime_type`, `size_bytes`, `width`, `height`, `alt`, `folder`. Files are never stored in Postgres.
- **projects** — `slug`, `title`, `category`, `summary`, `description`, `features jsonb[]`, `technologies[]`, `live_url`, `cover_media_id`, `status draft|published`, `sort_order`.
- **project_images** — ordered screenshots per project with `caption` and `device desktop|mobile|other`. `media_id` is `on delete restrict`, so a used file cannot be deleted by accident.
- **site_config** — `content` and `settings` documents. Admins edit `draft`; **Publish** copies it to `published`. Anonymous visitors are granted the `published` column only (column-level grant).
- **promo_video** — single row: `video_media_id`, `poster_media_id`, `title`, `description`, `is_published`.
- **leads** + **lead_activity** — inquiries with status pipeline `new → contacted → interested → negotiation → won | lost`, notes timeline, attribution (`source`, `ref`, `utm_*`), `external_id` for idempotent integration upserts.

## Security model

1. **Proxy** (`src/proxy.ts`) refreshes the Supabase session for `/admin/*` and redirects signed-out users to `/admin/login`.
2. **Admin layout** calls `requireAdminPage()`; **every server action** calls `requireAdmin()` first.
3. **Row Level Security** enforces the same rules in the database, so even a bug in the app cannot expose leads or drafts to visitors. Verified anon results: published projects only; `leads`, `site_config.draft`, `admin_users` denied; storage uploads denied.
4. **Secret key** is used only in `server-only` modules: signed upload URLs, storage deletes, inserting public form leads, integration API.
5. **Uploads**: admin requests a signed URL (`createUploadTarget`) → browser `PUT`s the file straight to storage with progress (`upload-client.ts`) → `registerUploadedMedia` re-reads the stored object's size/type and **magic bytes**; mismatches are deleted. Buckets also enforce MIME and size limits. SVG is not accepted (script risk).
6. **Contact form**: zod validation, honeypot field, minimum fill time, per-IP rate limit (3 per 15 min, IP stored only as a salted hash).
7. **Headers**: `nosniff`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`; `/admin` is `noindex` and `no-store`.

## Rendering & caching

- Public pages use a cookie-less anon client and `revalidate = 300` (ISR).
- Any admin publish (content, settings, project, video) calls `revalidateSite()` → `revalidatePath("/", "layout")`, so the public site updates immediately — no redeploy needed, including replacing the promotional video.
- Brand colours are CSS variables set from `settings.colors` at runtime; derived tones use `color-mix()` and are re-declared on `[data-brand]`.
- Fonts are self-hosted via Fontsource (IBM Plex Sans Arabic + Readex Pro) — no build-time call to Google.

## Content model

`src/lib/content/types.ts` defines `SiteContent` and `SiteSettings`; `defaults.ts` holds the Arabic defaults. `conform(defaults, input)` (`merge.ts`) reshapes any stored/submitted JSON to exactly the defaults' structure: unknown keys dropped, wrong types replaced, strings trimmed and capped. It runs when reading (robust to schema changes) and on every admin save (server-side sanitisation).

## Swapping the storage provider

Implement `StorageProvider` (`createSignedUpload`, `stat`, `head`, `remove`) in `src/lib/storage/<provider>.ts`, register it in `getStorage()`, set `STORAGE_PROVIDER`, and update `publicMediaUrl()` in `src/lib/media.ts`. Cloudflare R2 (S3-compatible, free egress, 10 GB free) is the natural next step if videos outgrow Supabase's free tier.

## Previous-work inventory

`data/projects/<slug>/project.json` + `screenshots/` were produced by inspecting the original source folders read-only and capturing real screenshots (live site for NONA, local runs for the others). `npm run db:seed` uploads them (WebP, ≤ 2400 px) and creates the project rows. `seed-config.json` controls order, drafts and excluded images.
