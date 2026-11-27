import { requireAdminPage } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { AdminProviders } from "@/components/admin/Providers";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  const supabase = await createSessionClient();
  const { count } = await supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "new");

  return (
    <AdminProviders>
      <AdminShell email={admin.email} role={admin.role} newLeads={count ?? 0}>
        {children}
      </AdminShell>
    </AdminProviders>
  );
}
