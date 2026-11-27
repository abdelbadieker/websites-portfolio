"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { discardConfigDraft, publishConfig, saveContentDraft } from "@/lib/actions/admin/config";
import { defaultContent } from "@/lib/content/defaults";
import type { SiteContent } from "@/lib/content/types";
import { ConfigToolbar } from "./ConfigToolbar";
import { ValueField, type Json } from "./ContentFields";
import { useAdminUi } from "./Providers";
import { CONTENT_SECTIONS } from "./lib/labels";
import { Alert, Card, buttonClass, inputClass } from "./ui";
import { cn } from "./lib/format";

type SectionKey = keyof SiteContent;

export function ContentEditor({
  draft,
  published,
  initialSection,
}: {
  draft: SiteContent;
  published: SiteContent;
  initialSection?: string;
}) {
  const { toast, confirm } = useAdminUi();
  const [value, setValue] = useState<SiteContent>(draft);
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(draft));
  const [publishedJson, setPublishedJson] = useState(() => JSON.stringify(published));
  const [pending, setPending] = useState<"save" | "publish" | "discard" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<SectionKey>(
    CONTENT_SECTIONS.some((s) => s.key === initialSection) ? (initialSection as SectionKey) : "hero",
  );

  const json = useMemo(() => JSON.stringify(value), [value]);
  const localDirty = json !== savedJson;
  const draftDiffers = savedJson !== publishedJson;

  const dirtyRef = useRef(localDirty);
  useEffect(() => {
    dirtyRef.current = localDirty;
  }, [localDirty]);
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  const sectionDiff = useMemo(() => {
    const saved = JSON.parse(savedJson) as SiteContent;
    const pub = JSON.parse(publishedJson) as SiteContent;
    const out = new Map<SectionKey, "local" | "draft" | null>();
    for (const s of CONTENT_SECTIONS) {
      const cur = JSON.stringify(value[s.key]);
      out.set(s.key, cur !== JSON.stringify(saved[s.key]) ? "local" : cur !== JSON.stringify(pub[s.key]) ? "draft" : null);
    }
    return out;
  }, [value, savedJson, publishedJson]);

  /** Saves the draft; returns the server-sanitised JSON (or null on failure). */
  const save = async (): Promise<string | null> => {
    setError(null);
    const res = await saveContentDraft(value);
    if (!res.ok || !res.data) {
      const msg = res.ok ? "تعذر الحفظ" : res.error;
      setError(msg);
      toast(msg, "error");
      return null;
    }
    const savedNow = JSON.stringify(res.data.content);
    setValue(res.data.content);
    setSavedJson(savedNow);
    return savedNow;
  };

  const onSave = async () => {
    setPending("save");
    try {
      if (await save()) toast("تم حفظ المسودة. لن تظهر للزوار قبل النشر.");
    } finally {
      setPending(null);
    }
  };

  const onPublish = async () => {
    const ok = await confirm({
      title: "نشر تغييرات المحتوى؟",
      description: "ستظهر النصوص الجديدة لكل زوار الموقع فوراً.",
      confirmLabel: "نشر الآن",
      tone: "default",
    });
    if (!ok) return;
    setPending("publish");
    try {
      // Publish exactly what the server saved (not a stale render snapshot).
      let publishedNow = savedJson;
      if (localDirty) {
        const savedNow = await save();
        if (!savedNow) return;
        publishedNow = savedNow;
      }
      const res = await publishConfig("content");
      if (!res.ok) {
        setError(res.error);
        toast(res.error, "error");
        return;
      }
      setPublishedJson(publishedNow);
      setSavedJson(publishedNow);
      toast(res.message ?? "تم النشر");
    } finally {
      setPending(null);
    }
  };

  const onDiscard = async () => {
    const ok = await confirm({
      title: "تجاهل كل التغييرات غير المنشورة؟",
      description: "ستعود كل الأقسام إلى النسخة المنشورة حالياً، وتُفقد التعديلات غير المنشورة.",
      confirmLabel: "تجاهل التغييرات",
    });
    if (!ok) return;
    setPending("discard");
    try {
      const res = await discardConfigDraft("content");
      if (!res.ok || !res.data) {
        toast(res.ok ? "تعذر التنفيذ" : res.error, "error");
        return;
      }
      const v = res.data.value as SiteContent;
      setValue(v);
      setSavedJson(JSON.stringify(v));
      setPublishedJson(JSON.stringify(v));
      toast(res.message ?? "تم");
    } finally {
      setPending(null);
    }
  };

  const onResetSection = async () => {
    const meta = CONTENT_SECTIONS.find((s) => s.key === section);
    const ok = await confirm({
      title: `استعادة النص الافتراضي لقسم «${meta?.label}»؟`,
      description: "ستُستبدل نصوص هذا القسم بالنص الافتراضي. يمكنك المراجعة قبل الحفظ، ولن يتغير شيء للزوار قبل النشر.",
      confirmLabel: "استعادة الافتراضي",
      tone: "default",
    });
    if (!ok) return;
    setValue((cur) => ({ ...cur, [section]: structuredClone(defaultContent[section]) }));
    toast("تمت الاستعادة. اضغط «حفظ المسودة» لحفظها.", "info");
  };

  const meta = CONTENT_SECTIONS.find((s) => s.key === section) ?? CONTENT_SECTIONS[0];

  return (
    <div className="space-y-5 pb-20">
      <ConfigToolbar
        title="محتوى الموقع"
        localDirty={localDirty}
        draftDiffers={draftDiffers}
        pending={pending}
        onSave={onSave}
        onPublish={onPublish}
        onDiscard={onDiscard}
      />
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="grid gap-5 lg:grid-cols-[15rem_1fr]">
        {/* Section navigation: select on mobile, list on desktop */}
        <div>
          <label htmlFor="section-select" className="sr-only">
            القسم
          </label>
          <select
            id="section-select"
            value={section}
            onChange={(e) => setSection(e.target.value as SectionKey)}
            className={cn(inputClass, "lg:hidden")}
          >
            {CONTENT_SECTIONS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
                {sectionDiff.get(s.key) ? " •" : ""}
              </option>
            ))}
          </select>
          <nav className="sticky top-20 hidden rounded-xl border border-line bg-white p-2 lg:block" aria-label="أقسام المحتوى">
            <ul className="space-y-0.5">
              {CONTENT_SECTIONS.map((s) => {
                const diff = sectionDiff.get(s.key);
                return (
                  <li key={s.key}>
                    <button
                      type="button"
                      onClick={() => setSection(s.key)}
                      aria-current={section === s.key ? "true" : undefined}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-[13.5px]",
                        section === s.key ? "bg-ink text-paper" : "text-ink-3 hover:bg-paper-2",
                      )}
                    >
                      <span className="truncate">{s.label}</span>
                      {diff ? (
                        <span
                          className={cn("size-2 shrink-0 rounded-full", diff === "local" ? "bg-amber-500" : "bg-sky-500")}
                          title={diff === "local" ? "تغييرات غير محفوظة" : "مسودة غير منشورة"}
                        />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 border-t border-line px-3 pt-2 text-[11.5px] leading-5 text-muted">
              <span className="me-1 inline-block size-2 rounded-full bg-amber-500" /> غير محفوظ
              <span className="ms-3 me-1 inline-block size-2 rounded-full bg-sky-500" /> غير منشور
            </p>
          </nav>
        </div>

        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="text-[15px] font-semibold">{meta.label}</h2>
              <p className="mt-0.5 text-[13px] text-muted">{meta.description}</p>
            </div>
            <button type="button" className={buttonClass("ghost", "sm")} onClick={onResetSection} disabled={pending !== null}>
              <RotateCcw className="size-4" aria-hidden />
              استعادة النص الافتراضي
            </button>
          </div>
          <div className="p-4 sm:p-5">
            <ValueField
              key={section}
              path={[section]}
              value={value[section] as unknown as Json}
              template={defaultContent[section] as unknown as Json}
              onChange={(v) => setValue((cur) => ({ ...cur, [section]: v as unknown as SiteContent[SectionKey] }))}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
