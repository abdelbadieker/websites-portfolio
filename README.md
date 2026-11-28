# Arabic Digital Agency Portfolio & Admin Platform

**Live (Cloudflare Workers):** https://websites-portfolio.abdelbadie-kertimi1212.workers.dev  ·  media on Cloudflare R2  ·  previous host: https://websites-portfolio-bice.vercel.app

Arabic-first (RTL) portfolio and client-acquisition website for an Algerian digital agency, with a private admin dashboard to manage everything without touching code.

- **Public site**: hero, real previous projects with galleries, services, interactive capabilities explorer, visual identity + domain service, live colour/category customizer, process, promotional video (placeholder until uploaded), why us, FAQ, final CTA and inquiry form. WhatsApp is the main conversion channel.
- **Admin** (`/admin`): overview, projects, media library, promotional video management («إدارة الفيديو التعريفي»), website content, leads inbox, settings, draft preview.
- **Stack**: Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Framer Motion · Lucide · Supabase (Postgres, Auth) · Cloudflare Workers (OpenNext) + R2 media storage · Zod.

## Quick start

```bash
npm install
cp .env.example .env.local        # fill in your Supabase keys
npm run db:migrate                # schema + Row Level Security
npm run db:setup-storage          # `images` and `videos` buckets
npm run db:seed                   # default Arabic content + projects from data/projects
npm run admin:create -- you@example.com "a-strong-password" owner
npm run dev                       # http://localhost:3000  ·  admin: /admin
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js dev server / production build / serve build |
| `npm run typecheck` · `lint` · `check` | TypeScript, ESLint, both |
| `npm run db:migrate` (`:status`) | Applies `supabase/migrations/*.sql` in order (tracked in `_migrations`) |
| `npm run db:setup-storage` | Creates/updates storage buckets and their type/size limits |
| `npm run db:seed` | Seeds `site_config` (only if missing) and portfolio projects from `data/projects/*` |
| `npm run admin:create -- <email> <password> [role]` | Creates or promotes an administrator (`owner`, `admin`, `editor`) |

## Project layout

```
src/
  app/(site)/            public pages (homepage, /projects/[slug]) — ISR, revalidated on publish
  app/admin/             private dashboard (protected by proxy + layout + RLS)
  app/api/integrations/  bearer-token API for the outreach pipeline
  components/site/       public UI (sections, frames, customizer, gallery, video player)
  components/admin/      dashboard UI
  lib/
    content/             editable copy: types, Arabic defaults, shape-preserving sanitiser
    data/                data access (public = anon client, admin = session client)
    storage/             storage provider abstraction (Supabase today, swappable)
    actions/             server actions (uploads, contact form, admin/*)
    supabase/            clients: public (anon), session (RLS), service (server-only)
  proxy.ts               /admin session refresh + redirect to login
supabase/migrations/     SQL schema + RLS policies
scripts/                 db + admin CLI scripts
data/projects/           inventory of real previous projects + screenshots (seed source)
docs/                    architecture, deployment, admin guide, outreach, QA report
```

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — modules, data model, security model, media pipeline
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Vercel + Supabase deployment, costs, domain
- [docs/ADMIN-GUIDE.md](docs/ADMIN-GUIDE.md) — how to use the dashboard (incl. uploading the promo video)
- [docs/outreach/](docs/outreach/) — customer journey, Arabic message templates, integration spec
- [docs/QA-REPORT.md](docs/QA-REPORT.md) — what was tested and the results

## Security notes

- Secrets live only in `.env.local` / Vercel env vars. `SUPABASE_SECRET_KEY` is imported only from `server-only` modules.
- Every table has Row Level Security. Visitors (anon) can read only published projects/media/config; leads and drafts are admin-only.
- Admin access requires a row in `admin_users` — signing up to Supabase Auth grants nothing.
- Uploads go browser → storage via one-time signed URLs issued only to admins; the server re-checks size, type and magic bytes and deletes invalid files.
