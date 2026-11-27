"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Info, Sparkles } from "lucide-react";
import type { SiteContent } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../primitives";
import { CapabilityVisual } from "./CapabilityVisuals";

export function Capabilities({ copy }: { copy: SiteContent["capabilities"] }) {
  const groups = copy.groups;
  const [groupId, setGroupId] = useState(groups[0]?.id ?? "business");
  const group = groups.find((g) => g.id === groupId) ?? groups[0];
  const [featureId, setFeatureId] = useState(group?.features[0]?.id ?? "");
  const feature = group?.features.find((f) => f.id === featureId) ?? group?.features[0];

  if (!group) return null;

  const selectGroup = (id: typeof groupId) => {
    setGroupId(id);
    const g = groups.find((x) => x.id === id);
    setFeatureId(g?.features[0]?.id ?? "");
  };

  return (
    <section id="capabilities" className="bg-paper-2 py-24 sm:py-32" aria-labelledby="capabilities-title">
      <div className="container-x">
        <SectionHeading index="03" eyebrow={copy.eyebrow} title={copy.title} subtitle={copy.subtitle} />

        <div
          role="tablist"
          aria-label="أنواع المواقع"
          className="no-scrollbar -mx-4 mt-12 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {groups.map((g) => (
            <button
              key={g.id}
              role="tab"
              type="button"
              aria-selected={g.id === group.id}
              aria-controls="capability-panel"
              onClick={() => selectGroup(g.id)}
              className={cn(
                "shrink-0 rounded-full border px-5 py-2.5 text-[0.95rem] transition duration-300",
                g.id === group.id ? "border-ink bg-ink text-paper" : "border-line bg-paper hover:border-ink/40",
              )}
            >
              {g.title}
            </button>
          ))}
        </div>

        <div id="capability-panel" role="tabpanel" className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
          <div className="rounded-[1.75rem] border border-line bg-paper p-6 sm:p-8">
            <p className="text-muted">{group.description}</p>
            <ul className="mt-6 grid gap-1.5" aria-label="الميزات">
              {group.features.map((f) => {
                const on = f.id === feature?.id;
                return (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => setFeatureId(f.id)}
                      onMouseEnter={() => setFeatureId(f.id)}
                      aria-pressed={on}
                      className={cn(
                        "flex w-full items-center justify-between gap-4 rounded-2xl px-4 py-3.5 text-start transition duration-300",
                        on ? "bg-ink text-paper" : "hover:bg-paper-2",
                      )}
                    >
                      <span className="font-medium">{f.title}</span>
                      <span className={cn("size-2 shrink-0 rounded-full transition", on ? "bg-accent" : "bg-paper-3")} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex flex-col gap-5">
            <div className="rounded-[1.75rem] border border-line bg-paper-3/50 p-4 sm:p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={group.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                >
                  <CapabilityVisual group={group.id} active={feature?.id ?? ""} />
                </motion.div>
              </AnimatePresence>
              <p className="mt-3 text-center text-xs text-muted">مثال توضيحي لطريقة عرض الميزة</p>
            </div>

            <AnimatePresence mode="wait">
              {feature && (
                <motion.div
                  key={feature.id}
                  className="grid gap-4 rounded-[1.75rem] bg-ink p-6 text-paper sm:grid-cols-2 sm:p-7"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  aria-live="polite"
                >
                  <div>
                    <p className="mb-2 flex items-center gap-2 text-sm text-muted-on-ink">
                      <Info className="size-4" /> ماذا تفعل؟
                    </p>
                    <p className="leading-7">{feature.what}</p>
                  </div>
                  <div>
                    <p className="mb-2 flex items-center gap-2 text-sm text-accent">
                      <Sparkles className="size-4" /> فائدتها لنشاطك
                    </p>
                    <p className="leading-7">{feature.benefit}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <p className="mt-8 flex items-start gap-2.5 text-sm leading-7 text-muted">
          <Info className="mt-1 size-4 shrink-0" />
          {copy.note}
        </p>
      </div>
    </section>
  );
}
