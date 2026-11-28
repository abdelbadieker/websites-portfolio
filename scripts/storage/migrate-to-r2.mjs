// Copies every file in the media library from Supabase Storage to R2,
// keeping the same {bucket}/{path} key, so only NEXT_PUBLIC_MEDIA_BASE_URL
// and STORAGE_PROVIDER need to change. Safe to re-run (skips copied files).
// Usage: node --env-file=.env.local scripts/storage/migrate-to-r2.mjs
import { createClient } from "@supabase/supabase-js";
import { AwsClient } from "aws4fetch";

const e = process.env;
for (const k of ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SECRET_KEY", "R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET"]) {
  if (!e[k]) {
    console.error(`✗ missing ${k}`);
    process.exit(1);
  }
}
const supabase = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const r2 = new AwsClient({ accessKeyId: e.R2_ACCESS_KEY_ID, secretAccessKey: e.R2_SECRET_ACCESS_KEY, service: "s3", region: "auto" });
const objectUrl = (key) =>
  `https://${e.R2_BUCKET}.${e.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${key.split("/").map(encodeURIComponent).join("/")}`;
const supabaseUrl = (bucket, path) =>
  `${e.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;

const { data: rows, error } = await supabase.from("media").select("id, bucket, path, mime_type, size_bytes");
if (error) throw error;

let copied = 0;
let skipped = 0;
for (const m of rows) {
  const key = `${m.bucket}/${m.path}`;
  const head = await r2.fetch(objectUrl(key), { method: "HEAD" });
  if (head.ok && Number(head.headers.get("content-length")) === Number(m.size_bytes)) {
    skipped++;
    continue;
  }
  const src = await fetch(supabaseUrl(m.bucket, m.path));
  if (!src.ok) {
    console.warn(`! ${key}: source ${src.status}`);
    continue;
  }
  const body = new Uint8Array(await src.arrayBuffer());
  const put = await r2.fetch(objectUrl(key), {
    method: "PUT",
    body,
    headers: { "Content-Type": m.mime_type, "Cache-Control": "public, max-age=31536000, immutable" },
  });
  if (!put.ok) throw new Error(`${key}: PUT ${put.status} ${await put.text()}`);
  copied++;
  process.stdout.write(".");
}
console.log(`\n✓ ${copied} copied, ${skipped} already in R2, ${rows.length} total`);
