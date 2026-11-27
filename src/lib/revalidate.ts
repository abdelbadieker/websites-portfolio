import "server-only";
import { revalidatePath } from "next/cache";

/** Refresh every public page after an admin publishes something. */
export function revalidateSite() {
  revalidatePath("/", "layout");
}
