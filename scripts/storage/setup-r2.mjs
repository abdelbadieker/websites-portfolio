// Creates the R2 media bucket, turns on its public r2.dev address and sets
// CORS so the admin can upload straight from the browser.
// Usage: node --env-file=.env.local scripts/storage/setup-r2.mjs
//   env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, R2_BUCKET,
//        R2_CORS_ORIGINS (comma-separated site origins allowed to upload)
const token = process.env.CLOUDFLARE_API_TOKEN;
const account = process.env.CLOUDFLARE_ACCOUNT_ID;
const bucket = process.env.R2_BUCKET || "portfolio-media";
if (!token || !account) {
  console.error("✗ CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are required");
  process.exit(1);
}
const origins = (process.env.R2_CORS_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const api = async (method, path, body) => {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/r2${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok && json.success !== false, json };
};

const list = await api("GET", "/buckets");
if (!list.ok) throw new Error(JSON.stringify(list.json.errors ?? list.json));
if (!(list.json.result?.buckets ?? []).some((b) => b.name === bucket)) {
  const created = await api("POST", "/buckets", { name: bucket });
  if (!created.ok) throw new Error(`create bucket: ${JSON.stringify(created.json.errors)}`);
  console.log(`✓ bucket ${bucket} created`);
} else console.log(`✓ bucket ${bucket} exists`);

const domain = await api("PUT", `/buckets/${bucket}/domains/managed`, { enabled: true });
if (!domain.ok) throw new Error(`r2.dev: ${JSON.stringify(domain.json.errors)}`);
console.log(`✓ public URL: https://${domain.json.result.domain}`);

const cors = await api("PUT", `/buckets/${bucket}/cors`, {
  rules: [
    {
      allowed: { origins, methods: ["GET", "HEAD", "PUT"], headers: ["content-type", "cache-control"] },
      exposeHeaders: ["ETag", "Content-Length"],
      maxAgeSeconds: 3600,
    },
  ],
});
if (!cors.ok) throw new Error(`cors: ${JSON.stringify(cors.json.errors)}`);
console.log(`✓ CORS for ${origins.join(", ")}`);
