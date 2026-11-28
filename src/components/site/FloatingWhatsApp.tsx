"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { WhatsAppOption } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./icons";
import { WhatsAppCta } from "./WhatsAppCta";

/**
 * Floating WhatsApp button — appears after the hero; hidden until at least
 * one number is configured. With several numbers it opens the chooser.
 */
export function FloatingWhatsApp({ options, label }: { options: WhatsAppOption[]; label: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (options.length === 0) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed bottom-5 left-5 z-40 sm:bottom-7 sm:left-7"
          initial={{ opacity: 0, scale: 0.6, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 20 }}
          transition={{ type: "spring", stiffness: 320, damping: 22 }}
        >
          <WhatsAppCta
            options={options}
            placement="floating"
            ariaLabel={label}
            className="group relative flex items-center gap-3 rounded-full bg-[#25D366] p-3.5 text-white shadow-[0_18px_40px_-12px_rgba(37,211,102,0.7)]"
          >
            <span className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-20 [animation-duration:2.6s]" />
            <WhatsAppIcon className="relative size-7" />
            <span className="relative hidden max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium transition-all duration-500 group-hover:max-w-[12rem] group-hover:pe-1 sm:inline">
              {label}
            </span>
          </WhatsAppCta>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
