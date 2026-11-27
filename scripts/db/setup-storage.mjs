// Creates / updates the Storage buckets used by the platform.
// Usage: npm run db:setup-storage
//
// images : public, 10 MB per file, raster images only (no SVG — avoids script-in-image risks)
// videos : public, MP4 only. VIDEO_MAX_MB defaults to 50 (Supabase Free plan's global cap).
//          On a paid plan raise it (and the project's global limit in the dashboard).
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("✗ NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY are required");
  process.exit(1);
}
const videoMax = Number(process.env.VIDEO_MAX_MB || 50);
const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const buckets = [
  {
    id: "images",
    options: {
      public: true,
      fileSizeLimit: "10MB",
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/x-icon", "image/vnd.microsoft.icon"],
    },
  },
  {
    id: "videos",
    options: { public: true, fileSizeLimit: `${videoMax}MB`, allowedMimeTypes: ["video/mp4"] },
  },
];

const { data: existing, error: listErr } = await supabase.storage.listBuckets();
if (listErr) throw listErr;
const ids = new Set((existing ?? []).map((b) => b.id));

for (const b of buckets) {
  const { error } = ids.has(b.id)
    ? await supabase.storage.updateBucket(b.id, b.options)
    : await supabase.storage.createBucket(b.id, b.options);
  if (error) {
    console.error(`✗ bucket ${b.id}: ${error.message}`);
    process.exitCode = 1;
  } else {
    console.log(`✓ bucket ${b.id} ${ids.has(b.id) ? "updated" : "created"} (${b.options.fileSizeLimit})`);
  }
}
