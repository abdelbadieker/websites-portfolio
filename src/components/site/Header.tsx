"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { WhatsAppIcon } from "./icons";
import { NAV } from "./nav";

export function Header({
  brandName,
  logoUrl,
  whatsappHref,
  ctaLabel,
}: {
  brandName: string;
  logoUrl: string | null;
  whatsappHref: string | null;
  ctaLabel: string;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-[background,box-shadow,backdrop-filter] duration-500",
        scrolled ? "bg-paper/85 shadow-[0_1px_0_var(--line)] backdrop-blur-xl" : "bg-transparent",
      )}
    >
      <div className="container-x flex h-[4.5rem] items-center justify-between gap-6">
        <a href="#top" className="flex items-center gap-2.5" aria-label={brandName}>
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin-provided logo of unknown dimensions
            <img src={logoUrl} alt={brandName} className="h-9 w-auto max-w-[160px] object-contain" />
          ) : (
            <span className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-full bg-ink font-display text-lg text-paper">
                {brandName.trim().charAt(0)}
              </span>
              <span className="font-display text-xl font-semibold">{brandName}</span>
            </span>
          )}
        </a>

        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="التنقل الرئيسي">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-full px-3 py-2 text-[0.92rem] text-ink/75 transition hover:bg-paper-2 hover:text-ink"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={whatsappHref ?? "#contact"}
            {...(whatsappHref ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            data-cta="whatsapp-header"
            className="hidden h-11 items-center gap-2 whitespace-nowrap rounded-full bg-ink px-5 text-sm font-medium text-paper transition hover:bg-ink-2 sm:inline-flex"
          >
            <WhatsAppIcon className="size-4" />
            {ctaLabel}
          </a>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="grid size-11 place-items-center rounded-full border border-line xl:hidden"
            aria-label="فتح القائمة"
            aria-expanded={open}
          >
            <Menu className="size-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col bg-ink text-paper xl:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-label="القائمة"
          >
            <div className="container-x flex h-[4.5rem] items-center justify-between">
              <span className="font-display text-xl">{brandName}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid size-11 place-items-center rounded-full border border-line-on-ink"
                aria-label="إغلاق القائمة"
              >
                <X className="size-5" />
              </button>
            </div>
            <nav className="container-x mt-6 flex flex-1 flex-col gap-1" aria-label="التنقل">
              {NAV.map((item, i) => (
                <motion.a
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="border-b border-line-on-ink py-4 font-display text-2xl"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * i + 0.05 }}
                >
                  {item.label}
                </motion.a>
              ))}
            </nav>
            <div className="container-x pb-8">
              <a
                href={whatsappHref ?? "#contact"}
                onClick={() => setOpen(false)}
                {...(whatsappHref ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="flex h-14 items-center justify-center gap-2 rounded-full bg-accent font-medium text-accent-ink"
              >
                <WhatsAppIcon className="size-5" />
                {ctaLabel}
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
