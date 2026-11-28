# QA report

Date: 2026-11-27 · Environment: Windows 11, Node 26, Next.js 16.2.9 (Turbopack), live Supabase project, built-in browser at 1440×900 / 1024×768 and 375×812. Admin flows tested with a dedicated QA admin account.

## Summary

| Area | Result |
| --- | --- |
| TypeScript (`tsc --noEmit`) | ✅ 0 errors |
| ESLint (whole repo) | ✅ 0 errors / 0 warnings |
| Production build (`next build`) | ✅ passes; `/` ISR 5 min, 3 project pages prerendered, admin routes dynamic |
| Public site — desktop & mobile | ✅ all sections render, RTL correct, no horizontal scroll at 375 px |
| Contact form | ✅ validation, error display without losing input, successful insert |
| Database security (RLS) as anonymous visitor | ✅ see table below |
| Integration API | ✅ 401 without/with wrong token, 200 GET, 200 POST upsert, 422 on invalid body |
| Admin — signed-out protection | ✅ every `/admin/*` route → 307 `/admin/login`; open-redirect attempts neutralised |
| Admin — signed-in flows | ✅ all tested end to end (below) |

## Public website

- Hero, projects showcase (3 published real projects, galleries), services, capabilities explorer (5 tabs, feature highlight + what/benefit), identity steps, domain service (ownership + transparent pricing notes), customizer (category, recommended + custom colours, light/dark, desktop/mobile preview), process 01–05, video placeholder/player, why us + about, FAQ, final CTA, contact + form, footer — verified visually.
- Project detail pages `/projects/nona`, `/projects/younes-kids`, `/projects/frame-it` render with real screenshots; draft project `winnerradar` is not reachable publicly.
- WhatsApp: with no number configured, CTAs fall back to `#contact` and the floating button is hidden (by design). With a (fake) number published, the homepage rendered 25 `wa.me/213…?text=<Arabic message>` links; clearing it removed them all.

## Admin dashboard (signed in as QA admin, owner role)

| Flow | Result |
| --- | --- |
| Login — wrong password → generic error; correct → `/admin` | ✅ |
| Overview — real counts (projects published/draft, media, video status, leads), WhatsApp warning | ✅ |
| Project create with 2 uploaded images + 1 fake PNG | ✅ per-file progress; fake file rejected by magic-byte check and deleted from storage |
| Set cover, reorder images, set device = mobile, save as draft | ✅ verified in DB |
| Project preview (draft banner) → publish → public page 404 → 200 and listed on homepage | ✅ |
| Delete project (confirm dialog; images kept in library) | ✅ |
| Media details — usage “not used”; replace file (confirm → new file, alt kept, old file deleted) | ✅ |
| Media delete (unused) → row + storage object removed | ✅ no orphans (rows = objects) |
| Media delete blocked when in use (usage lists project image + cover; delete disabled) | ✅ |
| Video: MP4 upload with progress → preview player → poster upload → title/description → publish | ✅ |
| Public homepage swaps placeholder for player automatically; video plays (`controls`, `playsInline`, no errors) | ✅ |
| Video delete (confirm) → file removed from storage, unpublished, placeholder back | ✅ |
| Content: edit → save draft (public unchanged) → `/admin/preview` shows draft (noindex) → publish from banner → public updated | ✅ |
| Content: “restore default text” for a section (confirm) → publish → public reverted | ✅ |
| Settings: WhatsApp number normalised (`0500 00 00 00` → `213500000000`), publish with unsaved edits, revert | ✅ |
| Leads: inbox with status counts, labels, search; detail with attribution (ref/utm); status change logged; note added; CSV export (UTF-8 BOM, Arabic headers); delete (confirm) | ✅ |

All test data (project, images, video, poster, leads, notes, content/settings edits) was removed afterwards; the database is back to the seeded state.

## Security checks (anonymous publishable key)

| Attempt | Result |
| --- | --- |
| Read projects | only the 3 published (draft hidden) |
| Read media | images of published projects only |
| Read / insert leads | `permission denied for table leads` |
| Read `site_config.draft` | `permission denied` (published column only) |
| Read `admin_users` | 0 rows |
| Upload to storage | rejected by RLS |
| Update a project | 0 rows affected |
| Secrets in committed files | none (`.env.local`, `.qa/`, internal inventory are git-ignored) |

## Issues found and fixed during QA

| Issue | Fix |
| --- | --- |
| Turbopack failed to resolve `next/font/google` (path contains a space) → 500 | Self-hosted fonts via Fontsource |
| Image optimizer rejected Supabase images: local network is NAT64 (`64:ff9b::/96` treated as private) | `dangerouslyAllowLocalIP` enabled **only in development**; production keeps SSRF protection |
| `remotePatterns` depended on env loaded after config | Static `**.supabase.co/storage/v1/object/public/**` pattern |
| Hero waited for JavaScript before becoming visible (LCP risk) | Hero uses CSS-only entrance animation |
| React 19 form auto-reset would wipe inputs and the anti-spam timestamp on validation errors | Submit through `onSubmit` + `startTransition` |
| Admin colour overrides didn't cascade to derived tones | Tokens re-declared on `[data-brand]` |
| Content/settings editors showed «مسودة غير منشورة» right after publishing (stale render snapshot) | Publish now records exactly the server-saved JSON |
| Nav wrapped between 1024–1280 px | Desktop nav from `xl`, menu drawer below |
| Duplicate React keys / long technology labels | Index-based keys, labels trimmed |
| Hero project chip clipped on phones | Max width + truncation |
| Deprecated `priority` prop on `next/image` (v16) | Replaced with `preload` |
| Stale Turbopack dev cache returned 404 for `/admin/login` after a route-type regeneration | Not a code issue — fixed by deleting `.next`; noted here in case it recurs |

## Known limitations

- Multi-step admin writes (project save with images, media replace) are not wrapped in a single transaction; a mid-way failure can leave partial state (re-saving fixes it). Possible follow-up: Postgres RPC functions.
- An uploaded video that is never saved stays in the library if the admin leaves the page (the «تجاهل الفيديو الجديد» button deletes it).
- Supabase Free plan: 50 MB max upload (promo video must be compressed — see DEPLOYMENT.md §5) and projects pause after a week of inactivity.
- Arabic UI only (no FR/EN version of the agency site yet).
- The QA admin `qa-admin@portfolio.test` still exists (password in the git-ignored `.qa/admin-credentials.local.md`). Delete it or change its password before launch.

## Introductory video — positioning & loading fix (2026-11-28)

**Positioning root cause.** In `src/components/site/sections/Hero.tsx` the video wrapper reused the decorative mockup's negative inline-end margin (`lg:me-[-3rem] xl:me-[-5rem]`). In an RTL page "end" is the left side, so the video was pulled out of its grid column past the container padding and the hero's `overflow-hidden` clipped it at the screen edge. Fix: the video stays inside its (`min-w-0`) column, a fixed aspect-ratio box from the file's real dimensions, label chip kept inside the frame. Checked at 320 (computed), 375, 390, 430, 768, 1024, 1280, 1440, 1920 px: frame fully inside the viewport and the container at every width; the only page-width overflow found (contact form inputs at ~1024 px) was fixed with `min-w-0`.

**Slow playback root cause.** The uploaded MP4 was 53.5 MB for 45 s — 1080p H.264 at ~10 Mbps plus 317 kbps audio (already fast-start). It was served from the public `r2.dev` URL, which Cloudflare rate-limits and does not cache, without `Cache-Control`, and with no poster, so the player had to fetch video data just to show a frame. Measured on the development PC: r2.dev delivered 0.1–1.0 Mbps for the first 4 MB.

**Video optimisation.** Re-encoded with ffmpeg: H.264 High 1080p30, CRF 23 capped at 4.5 Mbps, 2-second keyframes (fast seeking), AAC 128 kbps, `+faststart`. Result 10.1 MB (1.88 Mbps) — 5.3× smaller, SSIM 0.991 vs the original (visually identical). Poster frame extracted as a 59 KB WebP. Original kept in R2 and in the media library (labelled backup).

| Measurement (same PC/connection, cold cache) | Original 53.5 MB | Optimised 10.1 MB |
| --- | --- | --- |
| Time to have 8 s of video buffered | not reached in 90 s (6.3 s buffered) | 1.8 s |
| Live site: click → playing (with sound) | — | 1.24 s |
| Live site: seek to 30 s (unbuffered) → playing | — | 0.67 s |
| Video bytes downloaded on page load | ~metadata, no poster | 0 (poster only) |

Time-to-first-frame alone was dominated by connection noise on this PC (0.4–4.4 s for either file), so it is not used as evidence.

**Delivery.** `cloudflare/worker.ts` serves `/media/*` from R2 through a binding: 206 byte ranges, ETag/304, `Cache-Control: public, max-age=31536000, immutable`, strict key validation (404 otherwise). Media now loads from the site's own origin instead of `r2.dev`. Raw throughput from this PC was too noisy to show a speed difference between `/media` and `r2.dev`; the gains are no rate limiting, correct caching and one origin. New uploads send the same `Cache-Control` and record video width/height.

**Player.** `VideoPlayer.tsx`: optimised `<Image>` poster, `preload="none"` until hover/focus/touch on the play button, real buffering indicator (`waiting`/`playing` events), error state with retry (video `src` on the element so errors actually fire — the old `<source>` child swallowed them), focus moves to the player after play, native controls (seek, volume, fullscreen), `playsInline`, no autoplay, spinner respects reduced motion.

**Regression checks (live).** CLS 0.0004; no console errors; all requests 200/206 (one cancelled range on seek is expected); `tsc`, ESLint and the production/Cloudflare builds pass. LCP could not be measured reliably in the hidden, throttled browser pane on this connection. The project has no automated test suite.

**Limits.** The admin cannot re-encode uploads in the browser; for future videos export H.264 1080p at ~4–5 Mbps with fast start (see `docs/DEPLOYMENT.md` §5). Edge caching of `/media` needs a custom domain (Cache API is unavailable on `workers.dev`).
