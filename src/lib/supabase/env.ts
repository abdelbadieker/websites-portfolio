// Supabase settings with an actionable error when one is missing.
// NEXT_PUBLIC_* are referenced literally so Next.js inlines them for the browser.

export function requiredEnv(name: string, value: string | undefined): string {
  const v = value?.trim();
  if (!v) {
    throw new Error(
      `Missing environment variable ${name}. Set it in .env.local (local) or in Vercel → Settings → Environment Variables.`,
    );
  }
  return v;
}

export const supabaseUrl = () => requiredEnv("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);

// The publishable key (sb_publishable_…) is safe for browsers; RLS protects data.
export const supabasePublishableKey = () =>
  requiredEnv(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

export const isSupabaseConfigured = () =>
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  );
