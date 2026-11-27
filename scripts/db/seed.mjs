// Seeds the database from local data:
//   1. site_config rows (content + settings) from src/lib/content/defaults.ts
//      (only when the rows don't exist yet — never overwrites admin edits)
//   2. portfolio projects from data/projects/<slug>/project.json + screenshots/
//      (skips slugs that already exist unless --force-projects)
// Screenshots are converted to WebP (max 2400px wide) and uploaded to the
// `images` bucket; only metadata goes in Postgres.
//
// Usage: npm run db:seed [-- --force-projects] [-- --draft]
import { readdir, readFile, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const args = new Set(process.argv.slice(2));
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("✗ NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY are required");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

let sharp = null;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.warn("! sharp not available — screenshots will be uploaded as-is");
}

// ---------------------------------------------------------------- config
const { defaultContent, defaultSettings } = await import("../../src/lib/content/defaults.ts");
for (const [k, value] of [
  ["content", defaultContent],
  ["settings", defaultSettings],
]) {
  const { data: existing } = await supabase.from("site_config").select("key").eq("key", k).maybeSingle();
  if (existing) {
    console.log(`✓ site_config.${k} exists — left untouched`);
    continue;
  }
  const { error } = await supabase
    .from("site_config")
    .insert({ key: k, draft: value, published: value, published_at: new Date().toISOString() });
  if (error) throw error;
  console.log(`✓ site_config.${k} seeded with defaults`);
}

// ---------------------------------------------------------------- projects
const CATEGORIES = new Set(["ecommerce", "restaurant", "services", "business", "real-estate", "booking", "landing", "portfolio", "education", "brand-identity", "other"]);
const root = path.resolve("data/projects");
let dirs = [];
try {
  dirs = (await readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
} catch {
  console.log("• no data/projects folder — skipping projects");
}

const month = () => {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

async function uploadImage(file, alt) {
  let buf = await readFile(file);
  let mime = file.endsWith(".png") ? "image/png" : "image/jpeg";
  let ext = file.endsWith(".png") ? "png" : "jpg";
  let width = null;
  let height = null;
  if (sharp) {
    const img = sharp(buf, { limitInputPixels: false });
    const meta = await img.metadata();
    const resized = meta.width && meta.width > 2400 ? img.resize({ width: 2400 }) : img;
    const out = await resized.webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
    buf = out.data;
    width = out.info.width;
    height = out.info.height;
    mime = "image/webp";
    ext = "webp";
  }
  const objectPath = `projects/${month()}/${randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("images").upload(objectPath, buf, { contentType: mime, cacheControl: "31536000" });
  if (error) throw new Error(`upload ${file}: ${error.message}`);
  const { data, error: insErr } = await supabase
    .from("media")
    .insert({ bucket: "images", path: objectPath, kind: "image", mime_type: mime, size_bytes: buf.length, width, height, alt, folder: "projects" })
    .select("*")
    .single();
  if (insErr) throw insErr;
  return data;
}

const firstSentence = (s) => {
  const m = String(s ?? "").match(/^[^.!؟?]+[.!؟?]/);
  return (m ? m[0] : String(s ?? "")).trim();
};

let cfg = { order: [], draft: [], category: {}, exclude: {} };
try {
  cfg = { ...cfg, ...JSON.parse(await readFile(path.join(root, "seed-config.json"), "utf8")) };
} catch {
  /* optional */
}
const rank = (d) => (cfg.order.indexOf(d) === -1 ? 999 : cfg.order.indexOf(d));
dirs.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));

let order = 0;
for (const dir of dirs) {
  const file = path.join(root, dir, "project.json");
  let p;
  try {
    p = JSON.parse(await readFile(file, "utf8"));
  } catch {
    continue;
  }
  if (p.type && p.type !== "website" && p.type !== "brand-identity") continue;
  const slug = String(p.slug || dir).toLowerCase();

  const { data: existing } = await supabase.from("projects").select("id").eq("slug", slug).maybeSingle();
  if (existing && !args.has("--force-projects")) {
    console.log(`✓ project ${slug} exists — skipped`);
    order++;
    continue;
  }
  if (existing) {
    await supabase.from("project_images").delete().eq("project_id", existing.id);
    await supabase.from("projects").delete().eq("id", existing.id);
  }

  const excluded = new Set(cfg.exclude[slug] ?? []);
  const shots = (Array.isArray(p.screenshots) ? p.screenshots : []).filter((s) => !excluded.has(s.file));
  const isDraft = args.has("--draft") || cfg.draft.includes(slug);
  const media = [];
  for (const s of shots) {
    const abs = path.join(root, dir, s.file);
    try {
      await stat(abs);
    } catch {
      console.warn(`  ! missing ${abs}`);
      continue;
    }
    const m = await uploadImage(abs, s.caption_ar || p.title_ar || p.name);
    media.push({ m, s });
    process.stdout.write(".");
  }

  const cover = media.find((x) => x.s.is_cover) ?? media.find((x) => x.s.device === "desktop") ?? media[0];
  const features = (p.features ?? []).map((f) => ({ title: f.title_ar || f.title_en, description: f.description_ar || "" }));
  const { data: proj, error } = await supabase
    .from("projects")
    .insert({
      slug,
      title: p.title_ar || p.name,
      category: CATEGORIES.has(cfg.category[slug]) ? cfg.category[slug] : CATEGORIES.has(p.category) ? p.category : "other",
      summary: firstSentence(p.description_ar),
      description: p.description_ar ?? null,
      features,
      technologies: p.technologies ?? [],
      live_url: p.live_url_verified && p.live_url ? p.live_url : null,
      cover_media_id: cover?.m.id ?? null,
      status: isDraft ? "draft" : "published",
      published_at: isDraft ? null : new Date().toISOString(),
      sort_order: order++,
    })
    .select("id")
    .single();
  if (error) throw error;

  if (media.length) {
    const rows = media.map(({ m, s }, i) => ({
      project_id: proj.id,
      media_id: m.id,
      caption: s.caption_ar ?? null,
      device: ["desktop", "mobile"].includes(s.device) ? s.device : "other",
      sort_order: i,
    }));
    const { error: imgErr } = await supabase.from("project_images").insert(rows);
    if (imgErr) throw imgErr;
  }
  console.log(`\n✓ project ${slug}: ${media.length} images`);
}
console.log("Done.");
