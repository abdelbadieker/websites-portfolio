import "server-only";
import { revalidatePath } from "next/cache";
import type { z } from "zod";

/** Refresh every admin page (they are all dynamic; this busts the client router cache). */
export function revalidateAdmin() {
  revalidatePath("/admin", "layout");
}

/** Flatten zod issues into { "a.b": "message" } for inline form errors. */
export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function invalid(error: z.ZodError, message = "يرجى مراجعة الحقول المحددة") {
  return { ok: false as const, error: message, fieldErrors: fieldErrorsFrom(error) };
}

/** Accept only absolute http(s) URLs. */
export function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}
