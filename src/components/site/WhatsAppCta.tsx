"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpLeft, X } from "lucide-react";
import type { WhatsAppOption } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./icons";

/**
 * Any WhatsApp call-to-action on the public site.
 *  - no number configured → scrolls to the inquiry form
 *  - one number           → plain link to wa.me
 *  - several numbers      → opens a small chooser listing every line
 */
export function WhatsAppCta({
  options,
  className,
  children,
  placement,
  ariaLabel,
  onNavigate,
}: {
  options: WhatsAppOption[];
  className?: string;
  children: React.ReactNode;
  placement: string;
  ariaLabel?: string;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(false);

  if (options.length <= 1) {
    const href = options[0]?.href ?? "#contact";
    return (
      <a
        href={href}
        {...(options[0] ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={className}
        data-cta={`whatsapp-${placement}`}
        aria-label={ariaLabel}
        onClick={onNavigate}
      >
        {children}
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        className={className}
        data-cta={`whatsapp-${placement}`}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      <WhatsAppChooser
        open={open}
        options={options}
        placement={placement}
        onClose={() => setOpen(false)}
        onPick={() => {
          setOpen(false);
          onNavigate?.();
        }}
      />
    </>
  );
}

function WhatsAppChooser({
  open,
  options,
  placement,
  onClose,
  onPick,
}: {
  open: boolean;
  options: WhatsAppOption[];
  placement: string;
  onClose: () => void;
  onPick: () => void;
}) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Portal target only exists in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          dir="rtl"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-md rounded-t-[1.75rem] bg-paper p-5 text-ink shadow-2xl sm:rounded-[1.75rem] sm:p-6"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p id={titleId} className="font-display text-xl">
                  تواصل معنا عبر واتساب
                </p>
                <p className="mt-1 text-sm text-muted">اختر الرقم الذي يناسبك، وستُفتح المحادثة برسالة جاهزة.</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="grid size-10 shrink-0 place-items-center rounded-full border border-line transition hover:bg-paper-2"
                aria-label="إغلاق"
              >
                <X className="size-4" />
              </button>
            </div>
            <ul className="mt-5 grid gap-2">
              {options.map((o) => (
                <li key={o.number}>
                  <a
                    href={o.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onPick}
                    data-cta={`whatsapp-${placement}-choice`}
                    className="group flex items-center gap-4 rounded-2xl border border-line bg-white px-4 py-3.5 transition hover:border-[#25D366] hover:bg-[#25D366]/5"
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#25D366] text-white">
                      <WhatsAppIcon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{o.label}</span>
                      <span className="block text-sm text-muted ltr text-right">{o.display}</span>
                    </span>
                    <ArrowUpLeft className="size-5 text-muted transition group-hover:text-ink" />
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
