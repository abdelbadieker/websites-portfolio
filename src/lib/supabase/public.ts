import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabasePublishableKey, supabaseUrl } from "./env";

/**
 * Cookie-less anonymous client for the public website. Keeps public pages
 * cacheable (ISR) and guarantees visitors only ever see what RLS allows anon
 * to read: published projects, published media, published config.
 */
export function createPublicClient() {
  return createClient(supabaseUrl(), supabasePublishableKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
