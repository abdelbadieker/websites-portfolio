// Applies supabase/migrations/*.sql in order and records them in
// public._migrations. Usage: npm run db:migrate [-- --status]
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const conn = process.env.SUPABASE_DB_URL;
if (!conn) {
  console.error("✗ Missing SUPABASE_DB_URL in .env.local");
  process.exit(1);
}

const dir = path.resolve("supabase/migrations");
const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
const statusOnly = process.argv.includes("--status");

const client = new pg.Client({ connectionString: conn, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(
    "create table if not exists public._migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  await client.query("alter table public._migrations enable row level security");
  const { rows } = await client.query("select name from public._migrations");
  const applied = new Set(rows.map((r) => r.name));

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`✓ ${file} (already applied)`);
      continue;
    }
    if (statusOnly) {
      console.log(`… ${file} (pending)`);
      continue;
    }
    const sql = await readFile(path.join(dir, file), "utf8");
    process.stdout.write(`→ applying ${file} … `);
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query("insert into public._migrations (name) values ($1)", [file]);
      await client.query("commit");
      console.log("done");
    } catch (err) {
      await client.query("rollback");
      console.log("failed");
      throw err;
    }
  }
} finally {
  await client.end();
}
