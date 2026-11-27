# QA report

Date: 2026-11-27 · Environment: Windows 11, Node 26, Next.js 16.2.9 (Turbopack), live Supabase project, built-in browser at 1440×900 and 375×812.

## Summary

| Area | Result |
| --- | --- |
| TypeScript (`tsc --noEmit`) | ✅ 0 errors |
| ESLint (whole repo) | ✅ 0 errors / 0 warnings |
| Production build (`next build`) | ✅ passes; `/` ISR 5 min, 3 project pages prerendered, admin routes dynamic |
| Public site — desktop & mobile | ✅ all sections render, RTL correct, no horizontal scroll at 375 px |
| Contact form | ✅ validation, error display without losing input, successful insert |
| Database security (RLS) as anonymous visitor | ✅ see table below |
| Integration API | ✅ 401 without/with wrong token, 200 with token, 422 on invalid body |
| Admin — signed-out protection | ✅ every `/admin/*` route → 307 `/admin/login`; open-redirect attempts neutralised |
| Admin — signed-in flows | ⚠️ **not executed** — no admin account exists yet (account creation needs your approval) |

## Public website

- Hero, projects showcase (3 published real projects, galleries), services, capabilities explorer (5 tabs, feature highlight + what/benefit), identity steps, domain service (ownership + transparent pricing notes), customizer (category, recommended + custom colours, light/dark, desktop/mobile preview), process 01–05, video placeholder, why us + about, FAQ, final CTA, contact + form, footer — verified visually.
- Project detail pages `/projects/nona`, `/projects/younes-kids`, `/projects/frame-it` render with real screenshots; draft project `winnerradar` is not reachable publicly.
- WhatsApp: no number is configured yet, so every WhatsApp CTA falls back to `#contact` and the floating button is hidden (by design). Link generation (`wa.me/<digits>?text=<Arabic message>`) is centralised in `src/lib/whatsapp.ts`; once a number is published in Settings all CTAs switch automatically.
- Video: no video uploaded → designed placeholder shown, no fake video. The player (MP4, poster, play overlay, native controls incl. fullscreen, `playsInline` for iOS) appears when `promo_video.is_published` and a file exist.

## Contact form

1. Name + phone «12» → server returns «يرجى تصحيح الحقول المشار إليها.» with field error «يرجى كتابة رقم هاتف صحيح»; typed values kept; anti-spam timestamp kept.
2. Valid data → success state; row stored in `leads` with status `new`, source `website_form`, salted IP hash. The test row was deleted afterwards.

## Security checks (anonymous publishable key)

| Attempt | Result |
| --- | --- |
| Read projects | only the 3 published (draft hidden) |
| Read media | 36 rows = images of published projects only |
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
| Nav wrapped between 1024–1280 px | Desktop nav from `xl`, menu drawer below |
| Duplicate React keys / long technology labels | Index-based keys, labels trimmed |
| Hero project chip clipped on phones | Max width + truncation |
| Deprecated `priority` prop on `next/image` (v16) | Replaced with `preload` |

## Not yet verified (needs an admin account)

Login with real credentials, project create/edit/reorder/publish, screenshot upload & drag reorder, media replace/delete, **video upload → preview → publish → public player**, content/settings draft → preview → publish, lead status/notes/CSV export. The code type-checks, lints and builds; these flows should be exercised once an admin exists (see `docs/ADMIN-GUIDE.md`).

## Known limitations

- Multi-step admin writes (project save with images, media replace) are not wrapped in a single transaction; a mid-way failure can leave partial state (re-saving fixes it). Possible follow-up: Postgres RPC functions.
- Supabase Free plan: 50 MB max upload (promo video must be compressed — see DEPLOYMENT.md §5) and projects pause after a week of inactivity.
- Arabic UI only (no FR/EN version of the agency site yet).

## Update — signed-in admin testing (QA admin account, 2026-11-27)

| Flow | Result |
| --- | --- |
| Login: wrong password → generic error; correct password → `/admin` | ✅ |
| Overview: real counts (4 projects: 3 published / 1 draft, media, no video, 0 leads), WhatsApp warning | ✅ |
| Create project with 2 uploaded images + 1 fake PNG | ✅ images uploaded with per-file progress; fake file rejected by magic-byte check and deleted from storage |
| Set cover, reorder images, set device = mobile, save as draft | ✅ verified in DB |
| Project preview (draft banner) → publish → public page 404 → 200 and listed on homepage | ✅ |
| Delete project (confirm dialog; images kept in library) | ✅ |
| Media details: usage “not used”, replace file (confirm dialog → new file, alt kept, old file deleted) | ✅ |
| Media delete (unused) → row + storage object removed, redirect to library | ✅ (44 rows = 44 objects, no orphans) |
| Delete of an in-use image blocked | ⏳ not finished (browser timed out) |
| Promo video upload/publish, content & settings publish, leads status/notes/CSV | ⏳ not yet tested |

Test data created during these checks was removed except one unused image ("QA mobile") in the media library — delete it from مكتبة الوسائط.
The QA admin `qa-admin@portfolio.test` still exists; its password is in the git-ignored `.qa/admin-credentials.local.md`. Delete it or change its password before launch.
