import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth";
import { AdminProviders } from "@/components/admin/Providers";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

/** Full-width previews of the public site (no dashboard chrome). Admins only. */
export default async function PreviewLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return <AdminProviders>{children}</AdminProviders>;
}
