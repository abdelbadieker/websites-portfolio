# Deployment

The platform needs two things: **Supabase** (already set up: schema, RLS, buckets, seed data) and a **Next.js host** (Vercel recommended). Nothing in this guide is purchased automatically — every paid option below needs your approval.

## Cloudflare (Workers + R2) — free hosting for production

Why: Supabase Free storage caps files at 50 MB, 1 GB total and ~5 GB of downloads a month — too small for a promo video watched by many visitors. Cloudflare R2 stores media with **no download (egress) fees**, 10 GB free and uploads up to ~5 GB per file; Cloudflare Workers hosts the site free (100,000 requests/day, commercial use allowed). Supabase stays for the database and admin logins.

| Piece | Where |
| --- | --- |
| Site | Worker `websites-portfolio` (`wrangler.jsonc`, `open-next.config.ts`) |
| Page cache (ISR) | Workers KV `websites-portfolio-next-cache` |
| Publish → refresh tags | D1 `websites-portfolio-tags` (table created by `opennextjs-cloudflare deploy`) |
| Media | R2 bucket `portfolio-media` (keys `images/…`, `videos/…`), served by `cloudflare/worker.ts` at `/media/*` with range/ETag/immutable caching |
| Image optimisation | Cloudflare Images binding `IMAGES` (free tier: 5,000 unique transformations/month) |

One-time setup (dashboard, account owner): enable **R2**, and open **Workers & Pages** once to create the `workers.dev` subdomain.

```bash
# R2 bucket, public r2.dev URL and upload CORS
R2_CORS_ORIGINS="https://<worker>.<subdomain>.workers.dev,http://localhost:3000" \
  node --env-file=.env.local scripts/storage/setup-r2.mjs
# copy existing media from Supabase to R2 (same keys)
node --env-file=.env.local scripts/storage/migrate-to-r2.mjs
```

Runtime settings: non-secret values are in `wrangler.jsonc` → `vars` (`STORAGE_PROVIDER=r2`, `R2_ACCOUNT_ID`, `R2_BUCKET`, `VIDEO_MAX_MB`, `IMAGE_MAX_MB`). Secrets are stored with `wrangler secret put`: `SUPABASE_SECRET_KEY`, `INTEGRATION_API_TOKEN`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`. Build-time public values: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_MEDIA_BASE_URL`, `NEXT_PUBLIC_VIDEO_MAX_MB`, `NEXT_PUBLIC_IMAGE_MAX_MB`.

**Never build for Cloudflare in a folder that has `.env.local`**: `@opennextjs/cloudflare` bundles every `.env*` file into the worker. Build from a clean checkout (or in CI):

- Automatic: `.github/workflows/deploy-cloudflare.yml` builds on GitHub's Linux runners on every push to `main`. It stays idle until you add the repository **secret** `CLOUDFLARE_API_TOKEN` (GitHub → Settings → Secrets and variables → Actions). The public values above are repository **variables** (`CF_SITE_URL` maps to `NEXT_PUBLIC_SITE_URL`).
- Manual: `git worktree add ../cfbuild HEAD`, set the public values as environment variables, then `npx opennextjs-cloudflare build && npx opennextjs-cloudflare deploy` with `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` set.

Limits to watch on the free Workers plan: 10 ms CPU per request and 100,000 requests/day. Measured 2026-11-28 with cache interception on (cached pages served from KV without booting Next.js): median 8.8 ms, 90th percentile 18.9 ms, 0 errors in 51 requests (before: median 20.6 ms). First renders, admin pages and image optimisation can exceed 10 ms. If either is hit, Workers Paid is US$5/month. `r2.dev` URLs are rate-limited and meant for testing — connect a custom domain to the bucket once the agency domain is on Cloudflare, then update `NEXT_PUBLIC_MEDIA_BASE_URL`.

## Former Vercel deployment — paused 2026-11-28

The site moved to Cloudflare (above). The Vercel project `websites-portfolio` is **paused** (its URL returns 503) and **disconnected from GitHub**, so pushes no longer build it. Nothing was deleted: it can be resumed from the Vercel dashboard (Project → Settings → resume) or deleted there permanently. Its environment variables, including the R2 keys, are still stored in that project; delete them or the project if it will not be used again.

Historical details:

| Item | Value |
| --- | --- |
| Live URL | https://websites-portfolio-bice.vercel.app |
| Admin | https://websites-portfolio-bice.vercel.app/admin |
| Vercel project | `websites-portfolio` (Hobby plan, free) |
| Function region | `dub1` (Dublin — next to Supabase `eu-west-1`) |
| Auto-deploy | Connected to GitHub `abdelbadieker/websites-portfolio`; every push to `main` deploys to production |
| Env vars set | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (sensitive), `INTEGRATION_API_TOKEN` (sensitive), `NEXT_PUBLIC_SITE_URL`, `VIDEO_MAX_MB`, `NEXT_PUBLIC_VIDEO_MAX_MB`, `STORAGE_PROVIDER` |

Vercel's Hobby plan is limited to non-commercial use — treat this as temporary until the site moves to a free host that allows commercial use (see §4).

Local note: on the development PC, Node 26 rejects Vercel's new Let's Encrypt chain (`UNABLE_TO_GET_ISSUER_CERT`), so the Vercel CLI cannot run there; the deployment was made through the Vercel REST API with `curl`. Pushing to GitHub is the simplest way to redeploy.

## 1. Supabase (done — for reference / a new project)

```bash
# .env.local must contain the keys from .env.example
npm run db:migrate
npm run db:setup-storage
npm run db:seed
npm run admin:create -- you@example.com "a-strong-password" owner
```

Recommended dashboard settings (Supabase → Authentication):

- **Sign In / Providers → Email → disable "Allow new users to sign up".** Admin rights come only from `admin_users`, so sign-ups grant nothing, but closing them removes noise.
- **URL Configuration → Site URL**: your production URL (e.g. `https://your-domain.dz`).

Connection note: the direct host `db.<ref>.supabase.co` is IPv6-only. Scripts use the **session pooler** (`aws-1-eu-west-1.pooler.supabase.com:5432`, user `postgres.<ref>`); URL-encode special characters in the password.

## 2. Vercel

1. vercel.com → **Add New → Project → Import** the GitHub repository.
2. Framework: Next.js (auto). Build command `next build` (default).
3. **Environment variables** (Production + Preview):

| Name | Value | Exposure |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` | public |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` | public (RLS protects data) |
| `SUPABASE_SECRET_KEY` | `sb_secret_…` | **server only — never `NEXT_PUBLIC_`** |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain.dz` (or the `*.vercel.app` URL first) | public |
| `INTEGRATION_API_TOKEN` | 32+ random characters (optional) | server only |
| `VIDEO_MAX_MB`, `NEXT_PUBLIC_VIDEO_MAX_MB` | `50` on Supabase Free | — |

`SUPABASE_DB_URL` is **not** needed on Vercel (only for local migration scripts).

4. Deploy. After the first deploy, set `NEXT_PUBLIC_SITE_URL` to the final URL and redeploy once.

## 3. Domain (.dz / .com.dz / .com)

- `.dz` and `.com.dz` are registered through **NIC.dz** via an accredited registrar; `.com` through any registrar. The client should own the domain and the registrar account.
- In Vercel → Project → Settings → Domains add the domain, then at the registrar create the DNS records Vercel shows (typically `A @ 76.76.21.21` and `CNAME www cname.vercel-dns.com`). HTTPS is automatic.

## 4. Costs and limits (check current pricing pages before deciding)

| Service | Free tier | Things to know |
| --- | --- | --- |
| Supabase Free | 500 MB database, 1 GB file storage, **50 MB max file size** | Free projects **pause after ~1 week without activity** (a live site with visitors keeps it active). Upgrading (Pro, ~US$25/month) raises the file limit and removes pausing. |
| Vercel Hobby | Generous bandwidth & builds | Vercel's terms limit Hobby to **personal, non-commercial** use. For an agency site the compliant options are **Vercel Pro (~US$20/user/month)** or a host whose free tier allows commercial use (e.g. Netlify, Cloudflare Pages via OpenNext). **Decision needed from you.** |
| Image optimisation | Included quota on Vercel | Screenshots are stored as WebP ≤ 2400 px to keep usage low. |
| Cloudflare R2 (optional) | 10 GB storage, free egress | Only if videos exceed 50 MB or storage grows — needs a new storage provider file (see ARCHITECTURE.md). |

## 5. Promotional video sizing (Supabase Free)

Keep the MP4 under **50 MB**: H.264, 1920×1080 (or 1280×720), 30 fps, ~4 Mbps video + 128 kbps AAC audio ≈ 31 MB per minute. Enable "fast start" (moov atom at the start) so it begins playing before fully downloading — e.g. `ffmpeg -i in.mov -c:v libx264 -preset slow -crf 23 -maxrate 4M -bufsize 8M -c:a aac -b:a 128k -movflags +faststart out.mp4`.

## 6. Post-deploy checklist

- [ ] Sign in at `/admin/login` with your own admin account; delete or re-password any test admin.
- [ ] Settings: brand name, WhatsApp number, email, socials, logo, favicon → **Publish**.
- [ ] Review content and each project → publish what you want visible.
- [ ] Submit a test inquiry → it appears in Leads → delete it.
- [ ] Upload the promotional video when ready → preview → publish.
- [ ] Rotate any credential that was ever pasted into a chat or committed anywhere.
