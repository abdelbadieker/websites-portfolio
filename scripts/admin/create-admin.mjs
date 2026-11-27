// Creates (or promotes) a dashboard administrator.
// Usage:
//   npm run admin:create -- <email> <password> [owner|admin|editor]
// The password is set by you here and never stored in the repository.
// Re-running for an existing email only updates the role (and password if given).
import { createClient } from "@supabase/supabase-js";

const [email, password, role = "owner"] = process.argv.slice(2);
if (!email || !password) {
  console.error("Usage: npm run admin:create -- <email> <password> [owner|admin|editor]");
  process.exit(1);
}
if (!["owner", "admin", "editor"].includes(role)) {
  console.error("Role must be owner, admin or editor");
  process.exit(1);
}
if (password.length < 10) {
  console.error("Use a password of at least 10 characters");
  process.exit(1);
}

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function findUserByEmail(target) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === target.toLowerCase());
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

let user = await findUserByEmail(email);
if (user) {
  const { error } = await supabase.auth.admin.updateUserById(user.id, { password, email_confirm: true });
  if (error) throw error;
  console.log(`• existing user ${email} updated`);
} else {
  const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  user = data.user;
  console.log(`• user ${email} created`);
}

const { error: roleErr } = await supabase
  .from("admin_users")
  .upsert({ user_id: user.id, role }, { onConflict: "user_id" });
if (roleErr) throw roleErr;
console.log(`✓ ${email} is now an administrator (${role}). Sign in at /admin/login`);
