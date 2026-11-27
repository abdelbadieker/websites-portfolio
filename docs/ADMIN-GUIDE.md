# Admin guide — لوحة التحكم

Sign in at **`/admin/login`**. Accounts are created with `npm run admin:create -- <email> <password> [owner|admin|editor]`. Editors can manage projects, media, video, content and leads; settings changes need `owner` or `admin`.

## Draft → Preview → Publish

Website **content** and **settings** are edited as a draft. Nothing changes for visitors until you press **نشر التغييرات** (Publish). Use **المعاينة** (Preview) to see the whole homepage with your draft. Projects have their own draft/published status and preview page. Publishing refreshes the public site immediately.

## Sections

| Section | What you can do |
| --- | --- |
| نظرة عامة — Overview | Real counts: projects (published/draft), media, video status, leads, latest inquiries, warnings (e.g. WhatsApp number missing, unpublished changes) |
| المشاريع — Projects | Add/edit/delete, publish/unpublish, reorder, Arabic title/summary/description, category, features, technologies, live URL, multiple screenshots (upload or pick from library), captions, desktop/mobile tag, drag to reorder, set cover, preview |
| مكتبة الوسائط — Media | Upload images (JPG/PNG/WebP/AVIF/GIF/ICO ≤ 10 MB), filter by folder, edit alt text, see where a file is used, replace a file everywhere, delete unused files |
| إدارة الفيديو التعريفي — Promo video | Upload MP4 (progress + errors shown), upload/choose a poster image, title/description, preview, publish/unpublish, replace, delete |
| محتوى الموقع — Content | Every text on the homepage, section by section, plus SEO title/description/keywords |
| العملاء المحتملون — Leads | Inbox with status filters and search, status changes (جديد، تم التواصل، مهتم، تفاوض، تم الاتفاق، لم يتم), notes timeline, call / WhatsApp buttons, CSV export |
| الإعدادات — Settings | Brand name, logo, favicon, WhatsApp number + the six prefilled messages, email, phone, socials, portfolio URL, brand colours, footer |

## Uploading the promotional video (when it is ready)

1. Export MP4 (H.264 + AAC), ideally ≤ 50 MB on the free Supabase plan — see `docs/DEPLOYMENT.md` §5 for an ffmpeg command.
2. إدارة الفيديو التعريفي → **رفع فيديو** → wait for 100 %.
3. Add a poster image (a strong frame from the video, 1920×1080 JPG/WebP).
4. Check the preview, add title/description, switch **نشر** on, **حفظ التغييرات**.
5. The homepage swaps the placeholder for the player automatically. To replace it later, upload a new file and save — the old file is removed from storage.

## WhatsApp

The number is set once in Settings (formats like `0555 12 34 56` or `+213 555 12 34 56` are normalised to `213555123456`). Every button on the site — header, hero, after projects, services, final CTA, contact, floating button — uses it with its own prefilled Arabic message. Until a number is set, those buttons scroll to the inquiry form and the floating button is hidden.

## Leads from outreach links

Links like `https://your-domain.dz/?ref=LEAD123&utm_source=whatsapp&utm_medium=outreach&utm_campaign=nov` are remembered for the visit; if that visitor submits the form, the lead records `ref` and `utm_*` (shown on the lead page). See `docs/outreach/integration-spec.md`.
