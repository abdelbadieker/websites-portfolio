"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Clapperboard,
  ExternalLink,
  Eye,
  FileText,
  FolderKanban,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { logoutAction } from "@/lib/actions/admin/auth";
import type { AdminRole } from "@/lib/auth";
import { cn } from "./lib/format";
import { ROLE_LABELS } from "./lib/labels";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const NAV: NavItem[] = [
  { href: "/admin", label: "نظرة عامة", icon: LayoutDashboard, exact: true },
  { href: "/admin/projects", label: "المشاريع", icon: FolderKanban },
  { href: "/admin/media", label: "مكتبة الوسائط", icon: Images },
  { href: "/admin/video", label: "إدارة الفيديو التعريفي", icon: Clapperboard },
  { href: "/admin/content", label: "محتوى الموقع", icon: FileText },
  { href: "/admin/leads", label: "العملاء المحتملون", icon: Inbox },
  { href: "/admin/settings", label: "الإعدادات", icon: Settings },
  { href: "/admin/preview", label: "المعاينة", icon: Eye },
];

export function AdminShell({
  email,
  role,
  newLeads,
  children,
}: {
  email: string;
  role: AdminRole;
  newLeads: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the drawer on navigation and with Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between gap-2 border-b border-line px-4">
        <Link href="/admin" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <span className="grid size-8 place-items-center rounded-lg bg-ink font-display text-sm font-bold text-paper">ل</span>
          <span className="font-display text-[15px] font-semibold">لوحة التحكم</span>
        </Link>
        <button
          type="button"
          className="grid size-9 place-items-center rounded-lg text-muted hover:bg-paper-2 hover:text-ink lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="إغلاق القائمة"
        >
          <X className="size-5" />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="القائمة الرئيسية">
        <ul className="space-y-1">
          {NAV.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition-colors",
                    active ? "bg-ink text-paper" : "text-ink-3 hover:bg-paper-2 hover:text-ink",
                  )}
                >
                  <Icon className="size-[18px] shrink-0" aria-hidden />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.href === "/admin/leads" && newLeads > 0 ? (
                    <span
                      className={cn(
                        "min-w-6 rounded-full px-1.5 text-center text-[11px] font-semibold leading-5",
                        active ? "bg-paper text-ink" : "bg-accent text-accent-ink",
                      )}
                      aria-label={`${newLeads} جديد`}
                    >
                      {newLeads > 99 ? "99+" : newLeads}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 border-t border-line pt-4">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] text-ink-3 hover:bg-paper-2 hover:text-ink"
          >
            <ExternalLink className="size-[18px]" aria-hidden />
            عرض الموقع
          </a>
        </div>
      </nav>
      <div className="border-t border-line p-3">
        <Link
          href="/admin/account"
          onClick={() => setOpen(false)}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-paper-2",
            pathname === "/admin/account" && "bg-paper-2",
          )}
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-paper-3 text-ink-3">
            <UserRound className="size-4" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="ltr block truncate text-right text-[13px] font-medium text-ink">{email}</span>
            <span className="block text-[12px] text-muted">{ROLE_LABELS[role]}</span>
          </span>
        </Link>
        <form action={logoutAction} className="mt-1">
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[14px] text-ink-3 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="size-[18px]" aria-hidden />
            تسجيل الخروج
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:ps-64">
      {/* Desktop sidebar (right side in RTL) */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 border-e border-line bg-white lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      <div className={cn("fixed inset-0 z-50 lg:hidden", open ? "" : "pointer-events-none")} aria-hidden={!open}>
        <div
          className={cn("absolute inset-0 bg-ink/40 transition-opacity", open ? "opacity-100" : "opacity-0")}
          onClick={() => setOpen(false)}
        />
        <aside
          className={cn(
            "absolute inset-y-0 start-0 w-[min(18rem,85vw)] bg-white shadow-xl transition-transform duration-200",
            open ? "translate-x-0" : "translate-x-full",
          )}
          role="dialog"
          aria-modal="true"
          aria-label="القائمة"
          inert={!open}
        >
          {sidebar}
        </aside>
      </div>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-line bg-white/90 px-4 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="grid size-10 place-items-center rounded-lg border border-line bg-white"
          aria-label="فتح القائمة"
          aria-expanded={open}
        >
          <Menu className="size-5" />
        </button>
        <span className="font-display text-[15px] font-semibold">لوحة التحكم</span>
        <a href="/" target="_blank" rel="noopener noreferrer" className="grid size-10 place-items-center rounded-lg text-muted" aria-label="عرض الموقع">
          <ExternalLink className="size-5" />
        </a>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
