"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createServiceClient } from "@/lib/supabase/admin";
import { inquirySchema } from "@/lib/leads";

export interface InquiryState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
}

const MIN_FILL_MS = 2500; // bots submit instantly
const WINDOW_MIN = 15;
const MAX_PER_WINDOW = 3;

function ipHash(ip: string) {
  const salt = process.env.LEAD_HASH_SALT ?? process.env.INTEGRATION_API_TOKEN ?? "lead-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Public inquiry form. Validates on the server, applies a honeypot + timing
 * check + per-IP rate limit, then stores the lead with the secret key
 * (visitors have no direct database access to `leads`).
 */
export async function submitInquiry(_prev: InquiryState, formData: FormData): Promise<InquiryState> {
  // Honeypot: real visitors never see or fill this field.
  if (String(formData.get("company_website") ?? "").length > 0) {
    return { status: "success" };
  }
  const startedAt = Number(formData.get("started_at") ?? 0);
  if (!startedAt || Date.now() - startedAt < MIN_FILL_MS) {
    return { status: "error", message: "يرجى مراجعة البيانات ثم إعادة الإرسال." };
  }

  const raw = Object.fromEntries(
    ["name", "business_name", "phone", "email", "business_category", "requested_service", "message", "ref", "utm_source", "utm_medium", "utm_campaign"].map(
      (k) => [k, String(formData.get(k) ?? "")],
    ),
  );
  const parsed = inquirySchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", message: "يرجى تصحيح الحقول المشار إليها.", fieldErrors };
  }

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  const hash = ipHash(ip);
  const supabase = createServiceClient();

  const since = new Date(Date.now() - WINDOW_MIN * 60_000).toISOString();
  const { count } = await supabase
    .from("leads")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", hash)
    .gte("created_at", since);
  if ((count ?? 0) >= MAX_PER_WINDOW) {
    return { status: "error", message: "تم استلام عدة طلبات من جهازك. يرجى المحاولة لاحقاً أو مراسلتنا على واتساب." };
  }

  const { error } = await supabase.from("leads").insert({
    ...parsed.data,
    source: parsed.data.ref || parsed.data.utm_source ? "outreach_link" : "website_form",
    ip_hash: hash,
    user_agent: (h.get("user-agent") ?? "").slice(0, 300),
  });
  if (error) {
    console.error("[inquiry] insert failed", error);
    return { status: "error", message: "تعذر إرسال طلبك الآن. يرجى المحاولة مرة أخرى أو مراسلتنا على واتساب." };
  }
  return { status: "success" };
}
