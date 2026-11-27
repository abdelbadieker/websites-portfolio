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
