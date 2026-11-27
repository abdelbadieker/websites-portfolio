import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/admin";
import { LEAD_STATUSES } from "@/lib/types";

/**
 * Integration endpoint for the existing outreach pipeline (see
 * docs/outreach/integration-spec.md). Disabled unless INTEGRATION_API_TOKEN
 * is set. Auth: `Authorization: Bearer <INTEGRATION_API_TOKEN>`.
 *
 *   GET  /api/integrations/leads?since=ISO&limit=100  → leads created/updated since
 *   POST /api/integrations/leads                      → upsert by external_id
 *
 * This endpoint never sends WhatsApp messages.
 */
export const dynamic = "force-dynamic";

function authorized(req: NextRequest): boolean {
  const expected = process.env.INTEGRATION_API_TOKEN;
  if (!expected || expected.length < 32) return false;
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const deny = () => NextResponse.json({ error: "unauthorized" }, { status: 401 });

const PUBLIC_FIELDS =
  "id, external_id, name, business_name, phone, email, business_category, requested_service, message, status, notes, source, ref, utm_source, utm_medium, utm_campaign, created_at, updated_at";

export async function GET(req: NextRequest) {
  if (!authorized(req)) return deny();
  const since = req.nextUrl.searchParams.get("since");
  const limit = Math.min(Number(req.nextUrl.searchParams.get("limit") ?? 100) || 100, 500);
  let q = createServiceClient().from("leads").select(PUBLIC_FIELDS).order("updated_at", { ascending: true }).limit(limit);
  if (since) {
    const d = new Date(since);
    if (Number.isNaN(d.getTime())) return NextResponse.json({ error: "invalid_since" }, { status: 400 });
    q = q.gt("updated_at", d.toISOString());
  }
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: "db_error" }, { status: 500 });
  return NextResponse.json({ leads: data, next_since: data?.at(-1)?.updated_at ?? since ?? null });
}

const upsertSchema = z.object({
  external_id: z.string().trim().min(1).max(120),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  business_name: z.string().trim().max(160).nullish(),
  email: z.string().trim().max(200).nullish(),
  business_category: z.string().trim().max(60).nullish(),
  requested_service: z.string().trim().max(60).nullish(),
  message: z.string().trim().max(4000).nullish(),
  status: z.enum(LEAD_STATUSES).optional(),
  notes: z.string().trim().max(4000).nullish(),
  ref: z.string().trim().max(100).nullish(),
  utm_source: z.string().trim().max(100).nullish(),
  utm_medium: z.string().trim().max(100).nullish(),
  utm_campaign: z.string().trim().max(100).nullish(),
});

export async function POST(req: NextRequest) {
  if (!authorized(req)) return deny();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = upsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed", issues: parsed.error.issues }, { status: 422 });
  }
  const { data, error } = await createServiceClient()
    .from("leads")
    .upsert({ ...parsed.data, source: "outreach_pipeline" }, { onConflict: "external_id" })
    .select(PUBLIC_FIELDS)
    .single();
  if (error) return NextResponse.json({ error: "db_error", message: error.message }, { status: 500 });
  return NextResponse.json({ lead: data }, { status: 200 });
}
