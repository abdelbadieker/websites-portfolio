// Client-safe formatting helpers for the admin dashboard.
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const ADMIN_TIMEZONE = "Africa/Algiers";
export const ADMIN_LOCALE = "ar-DZ";

const dateTimeFmt = new Intl.DateTimeFormat(ADMIN_LOCALE, {
  timeZone: ADMIN_TIMEZONE,
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  numberingSystem: "latn",
});

const dateFmt = new Intl.DateTimeFormat(ADMIN_LOCALE, {
  timeZone: ADMIN_TIMEZONE,
  year: "numeric",
  month: "short",
  day: "numeric",
  numberingSystem: "latn",
});

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : dateTimeFmt.format(d);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : dateFmt.format(d);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}
