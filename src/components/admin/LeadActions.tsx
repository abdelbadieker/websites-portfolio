"use client";

import { useState, useTransition } from "react";
import { Save, Send, Trash2 } from "lucide-react";
import { addLeadNote, deleteLead, updateLeadNotes, updateLeadStatus } from "@/lib/actions/admin/leads";
import { LEAD_STATUSES, LEAD_STATUS_LABELS, type LeadStatus } from "@/lib/types";
import { useAdminUi } from "./Providers";
import { Spinner, buttonClass, inputClass } from "./ui";
import { cn } from "./lib/format";

export function LeadStatusForm({ id, status }: { id: string; status: LeadStatus }) {
  const { toast } = useAdminUi();
  const [value, setValue] = useState<LeadStatus>(status);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await updateLeadStatus(id, value);
          if (!res.ok) toast(res.error, "error");
          else toast(res.message ?? "تم التحديث");
        });
      }}
    >
      <label htmlFor="lead-status" className="sr-only">
        الحالة
      </label>
      <select id="lead-status" value={value} onChange={(e) => setValue(e.target.value as LeadStatus)} className={cn(inputClass, "w-auto min-w-40")}>
        {LEAD_STATUSES.map((s) => (
          <option key={s} value={s}>
            {LEAD_STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      <button type="submit" className={buttonClass("dark")} disabled={pending || value === status}>
        {pending ? <Spinner /> : null}
        تغيير الحالة
      </button>
    </form>
  );
}

export function LeadNoteForm({ id }: { id: string }) {
  const { toast } = useAdminUi();
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!body.trim()) return;
        start(async () => {
          const res = await addLeadNote(id, body);
          if (!res.ok) toast(res.error, "error");
          else {
            setBody("");
            toast(res.message ?? "تمت الإضافة");
          }
        });
      }}
    >
      <label htmlFor="lead-note" className="sr-only">
        ملاحظة جديدة
      </label>
      <textarea
        id="lead-note"
        rows={3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={4000}
        placeholder="اكتب ملاحظة عن المكالمة أو المتابعة…"
        className={inputClass}
      />
      <button type="submit" className={buttonClass("secondary", "sm")} disabled={pending || !body.trim()}>
        {pending ? <Spinner /> : <Send className="size-4" aria-hidden />}
        إضافة ملاحظة
      </button>
    </form>
  );
}

export function LeadNotesField({ id, notes }: { id: string; notes: string }) {
  const { toast } = useAdminUi();
  const [value, setValue] = useState(notes);
  const [saved, setSaved] = useState(notes);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-2">
      <label htmlFor="lead-notes" className="sr-only">
        ملاحظات عامة
      </label>
      <textarea id="lead-notes" rows={5} value={value} onChange={(e) => setValue(e.target.value)} maxLength={8000} className={inputClass} placeholder="ملخص احتياجات العميل، الميزانية، المواعيد…" />
      <button
        type="button"
        className={buttonClass("secondary", "sm")}
        disabled={pending || value === saved}
        onClick={() =>
          start(async () => {
            const res = await updateLeadNotes(id, value);
            if (!res.ok) toast(res.error, "error");
            else {
              setSaved(value);
              toast(res.message ?? "تم الحفظ");
            }
          })
        }
      >
        {pending ? <Spinner /> : <Save className="size-4" aria-hidden />}
        حفظ الملاحظات
      </button>
    </div>
  );
}

export function DeleteLeadButton({ id, name }: { id: string; name: string }) {
  const { toast, confirm } = useAdminUi();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={buttonClass("danger", "sm")}
      disabled={pending}
      onClick={async () => {
        const ok = await confirm({
          title: `حذف «${name}» نهائياً؟`,
          description: "ستُحذف بيانات العميل وكل ملاحظاته وسجل حالاته، ولا يمكن التراجع عن ذلك.",
          confirmLabel: "حذف نهائياً",
        });
        if (!ok) return;
        start(async () => {
          const res = await deleteLead(id);
          // On success the action redirects to the inbox.
          if (res && !res.ok) toast(res.error, "error");
        });
      }}
    >
      {pending ? <Spinner /> : <Trash2 className="size-4" aria-hidden />}
      حذف العميل
    </button>
  );
}
