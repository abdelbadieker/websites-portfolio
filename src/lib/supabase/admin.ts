import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requiredEnv, supabaseUrl } from "./env";

/**
 * Privileged client using the SECRET key (sb_secret_… / service role).
 * BYPASSES RLS. Use only in trusted server code after authorization checks:
 * storage signed-upload URLs, file deletion, inserting public form leads.
 * `server-only` makes any client-side import fail the build.
 */
export function createServiceClient() {
  return createClient(
    supabaseUrl(),
    requiredEnv(
      "SUPABASE_SECRET_KEY",
      process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY,
    ),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
