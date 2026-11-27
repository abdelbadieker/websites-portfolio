-- =====================================================================
-- Agency portfolio platform — core schema, RLS and helpers
-- Apply with: npm run db:migrate   (idempotent-safe guards where cheap)
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Admin users (who may use the dashboard) — managed with the secret key
-- (scripts/admin/create-admin.mjs). Clients can never insert themselves.
-- ---------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'admin' check (role in ('owner', 'admin', 'editor')),
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

create or replace function public.admin_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.admin_users where user_id = auth.uid();
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.admin_role() from public;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.admin_role() to authenticated;

drop policy if exists "admins read admin list" on public.admin_users;
create policy "admins read admin list" on public.admin_users
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- Media library — files live in Supabase Storage, rows hold metadata only
-- ---------------------------------------------------------------------
create table if not exists public.media (
  id          uuid primary key default gen_random_uuid(),
  bucket      text not null check (bucket in ('images', 'videos')),
  path        text not null,
  kind        text not null check (kind in ('image', 'video')),
  mime_type   text not null,
  size_bytes  bigint not null check (size_bytes > 0),
  width       int,
  height      int,
  alt         text,
  folder      text not null default 'general'
              check (folder in ('general', 'projects', 'branding', 'site', 'video', 'thumbnails')),
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (bucket, path)
);
create index if not exists media_folder_idx on public.media (folder, created_at desc);
drop trigger if exists media_updated_at on public.media;
create trigger media_updated_at before update on public.media
  for each row execute function public.set_updated_at();
alter table public.media enable row level security;

-- ---------------------------------------------------------------------
-- Portfolio projects
-- ---------------------------------------------------------------------
create table if not exists public.projects (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title          text not null check (char_length(title) between 1 and 160),
  category       text not null default 'other'
                 check (category in ('ecommerce', 'restaurant', 'services', 'business', 'real-estate',
                                     'booking', 'landing', 'portfolio', 'education', 'brand-identity', 'other')),
  summary        text,              -- short Arabic description (cards)
  description    text,              -- long Arabic description (detail view)
  features       jsonb not null default '[]'::jsonb,   -- [{ "title": "", "description": "" }]
  technologies   text[] not null default '{}',
  live_url       text check (live_url is null or live_url ~* '^https?://'),
  cover_media_id uuid references public.media(id) on delete set null,
  status         text not null default 'draft' check (status in ('draft', 'published')),
  sort_order     int not null default 0,
  published_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint features_is_array check (jsonb_typeof(features) = 'array')
);
create index if not exists projects_status_order_idx on public.projects (status, sort_order);
drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();
alter table public.projects enable row level security;

create table if not exists public.project_images (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  media_id    uuid not null references public.media(id) on delete restrict,
  caption     text,
  device      text not null default 'desktop' check (device in ('desktop', 'mobile', 'other')),
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  unique (project_id, media_id)
);
create index if not exists project_images_project_idx on public.project_images (project_id, sort_order);
alter table public.project_images enable row level security;

-- ---------------------------------------------------------------------
-- Site configuration with draft / published copies (content + settings)
-- ---------------------------------------------------------------------
create table if not exists public.site_config (
  key          text primary key check (key in ('content', 'settings')),
  draft        jsonb not null default '{}'::jsonb,
  published    jsonb not null default '{}'::jsonb,
  updated_at   timestamptz not null default now(),
  published_at timestamptz,
  updated_by   uuid references auth.users(id) on delete set null
);
alter table public.site_config enable row level security;

-- ---------------------------------------------------------------------
-- Promotional video (single row, id = 1)
-- ---------------------------------------------------------------------
create table if not exists public.promo_video (
  id              int primary key default 1 check (id = 1),
  video_media_id  uuid references public.media(id) on delete set null,
  poster_media_id uuid references public.media(id) on delete set null,
  title           text,
  description     text,
  is_published    boolean not null default false,
  published_at    timestamptz,
  updated_at      timestamptz not null default now(),
  updated_by      uuid references auth.users(id) on delete set null
);
insert into public.promo_video (id) values (1) on conflict (id) do nothing;
drop trigger if exists promo_video_updated_at on public.promo_video;
create trigger promo_video_updated_at before update on public.promo_video
  for each row execute function public.set_updated_at();
alter table public.promo_video enable row level security;

-- ---------------------------------------------------------------------
-- Leads (private) — inserted only by trusted server code
-- ---------------------------------------------------------------------
create table if not exists public.leads (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (char_length(name) between 2 and 120),
  business_name     text check (business_name is null or char_length(business_name) <= 160),
  phone             text not null check (char_length(phone) between 6 and 30),
  email             text check (email is null or char_length(email) <= 200),
  business_category text,
  requested_service text,
  message           text check (message is null or char_length(message) <= 4000),
  status            text not null default 'new'
                    check (status in ('new', 'contacted', 'interested', 'negotiation', 'won', 'lost')),
  notes             text,
  source            text not null default 'website_form',
  ref               text,
  utm_source        text,
  utm_medium        text,
  utm_campaign      text,
  external_id       text unique,
  ip_hash           text,
  user_agent        text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists leads_status_created_idx on public.leads (status, created_at desc);
create index if not exists leads_created_idx on public.leads (created_at desc);
create index if not exists leads_ip_created_idx on public.leads (ip_hash, created_at desc);
drop trigger if exists leads_updated_at on public.leads;
create trigger leads_updated_at before update on public.leads
  for each row execute function public.set_updated_at();
alter table public.leads enable row level security;

create table if not exists public.lead_activity (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid not null references public.leads(id) on delete cascade,
  type        text not null check (type in ('note', 'status')),
  body        text,
  from_status text,
  to_status   text,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists lead_activity_lead_idx on public.lead_activity (lead_id, created_at desc);
alter table public.lead_activity enable row level security;

-- =====================================================================
-- Row Level Security policies
-- =====================================================================

-- projects -------------------------------------------------------------
drop policy if exists "public reads published projects" on public.projects;
create policy "public reads published projects" on public.projects
  for select to anon, authenticated using (status = 'published' or public.is_admin());
drop policy if exists "admins write projects" on public.projects;
create policy "admins write projects" on public.projects
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- project_images -------------------------------------------------------
drop policy if exists "public reads images of published projects" on public.project_images;
create policy "public reads images of published projects" on public.project_images
  for select to anon, authenticated using (
    public.is_admin() or exists (
      select 1 from public.projects p where p.id = project_id and p.status = 'published'
    )
  );
drop policy if exists "admins write project images" on public.project_images;
create policy "admins write project images" on public.project_images
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- media ----------------------------------------------------------------
-- Public may read only rows that something published actually uses.
drop policy if exists "public reads published media" on public.media;
create policy "public reads published media" on public.media
  for select to anon, authenticated using (
    public.is_admin()
    or folder = 'site'
    or exists (
      select 1 from public.project_images pi
      join public.projects p on p.id = pi.project_id
      where pi.media_id = media.id and p.status = 'published'
    )
    or exists (
      select 1 from public.projects p where p.cover_media_id = media.id and p.status = 'published'
    )
    or exists (
      select 1 from public.promo_video v
      where v.is_published and (v.video_media_id = media.id or v.poster_media_id = media.id)
    )
  );
drop policy if exists "admins write media" on public.media;
create policy "admins write media" on public.media
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- site_config ----------------------------------------------------------
-- Visitors (anon) read rows but only the published column (see grants).
-- Signed-in non-admins get nothing; admins get draft + published.
drop policy if exists "public reads site config" on public.site_config;
create policy "public reads site config" on public.site_config
  for select to anon using (true);
drop policy if exists "admins write site config" on public.site_config;
create policy "admins write site config" on public.site_config
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke select on public.site_config from anon;
grant select (key, published, published_at) on public.site_config to anon;

-- promo_video ----------------------------------------------------------
drop policy if exists "public reads published video" on public.promo_video;
create policy "public reads published video" on public.promo_video
  for select to anon, authenticated using (is_published or public.is_admin());
drop policy if exists "admins write video" on public.promo_video;
create policy "admins write video" on public.promo_video
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- leads (admins only; inserts come from the server with the secret key) --
drop policy if exists "admins read leads" on public.leads;
create policy "admins read leads" on public.leads
  for select to authenticated using (public.is_admin());
drop policy if exists "admins update leads" on public.leads;
create policy "admins update leads" on public.leads
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "owners delete leads" on public.leads;
create policy "owners delete leads" on public.leads
  for delete to authenticated using (public.admin_role() in ('owner', 'admin'));
revoke all on public.leads from anon;
revoke all on public.lead_activity from anon;

drop policy if exists "admins read lead activity" on public.lead_activity;
create policy "admins read lead activity" on public.lead_activity
  for select to authenticated using (public.is_admin());
drop policy if exists "admins add lead activity" on public.lead_activity;
create policy "admins add lead activity" on public.lead_activity
  for insert to authenticated with check (public.is_admin());
