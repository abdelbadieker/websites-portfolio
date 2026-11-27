"use client";

// Generic form renderer driven by the shape of `defaultContent`:
// strings → input/textarea, string[] → list editor, object[] → repeatable cards,
// objects → nested groups. `id` fields are read-only.
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { FIELD_LABELS, ITEM_LABELS } from "./lib/labels";
import { buttonClass, inputClass } from "./ui";
import { cn } from "./lib/format";

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type Obj = { [key: string]: Json };

/** Arrays whose items carry fixed ids the public site relies on: edit + reorder only. */
const FIXED_ARRAYS = new Set(["services.items", "capabilities.groups", "identity.steps", "customizer.categories"]);

const isObj = (v: Json | undefined): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

function labelFor(key: string) {
  return FIELD_LABELS[key] ?? key;
}

/** Path without array indices, e.g. "capabilities.groups.features". */
function shapePath(path: string[]) {
  return path.filter((p) => !/^\d+$/.test(p)).join(".");
}

/** Empty item following the template's shape (ids get a fresh unique value). */
function blankFrom(template: Json): Json {
  if (typeof template === "string") return "";
  if (Array.isArray(template)) return [];
  if (isObj(template)) {
    const out: Obj = {};
    for (const [k, v] of Object.entries(template)) {
      out[k] = k === "id" && typeof v === "string" ? `item-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` : blankFrom(v);
    }
    return out;
  }
  return template;
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function previewOf(item: Json): string {
  if (typeof item === "string") return item;
  if (isObj(item)) {
    for (const k of ["title", "label", "q", "name"]) {
      const v = item[k];
      if (typeof v === "string" && v) return v;
    }
  }
  return "";
}

function TextField({
  id,
  label,
  value,
  template,
  onChange,
  readOnly,
}: {
  id: string;
  label: string;
  value: string;
  template: string;
  onChange: (v: string) => void;
  readOnly?: boolean;
}) {
  const long = template.length > 90 || value.length > 90 || template.includes("\n") || value.includes("\n");
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium text-ink">
        {label}
      </label>
      {readOnly ? (
        <p id={id} className="ltr rounded-lg bg-paper-2 px-3 py-2 text-left text-[13px] text-muted">
          {value}
        </p>
      ) : long ? (
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={Math.min(8, Math.max(3, Math.ceil(value.length / 90)))}
          maxLength={5000}
          className={inputClass}
        />
      ) : (
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} maxLength={5000} className={inputClass} dir="auto" />
      )}
    </div>
  );
}

function StringList({
  id,
  label,
  itemLabel,
  value,
  onChange,
}: {
  id: string;
  label: string;
  itemLabel: string;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-[13px] font-medium text-ink">{label}</legend>
      {value.length === 0 ? <p className="text-[12.5px] text-muted">القائمة فارغة.</p> : null}
      <ul className="space-y-2">
        {value.map((item, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <span className="w-5 shrink-0 text-center text-[12px] tabular-nums text-muted">{i + 1}</span>
            <input
              value={item}
              onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))}
              className={cn(inputClass, "py-1.5")}
              aria-label={`${itemLabel} ${i + 1}`}
              id={`${id}-${i}`}
              dir="auto"
            />
            <button type="button" className={buttonClass("ghost", "sm", "px-1.5")} disabled={i === 0} onClick={() => onChange(move(value, i, i - 1))} aria-label="للأعلى">
              <ArrowUp className="size-4" />
            </button>
            <button
              type="button"
              className={buttonClass("ghost", "sm", "px-1.5")}
              disabled={i === value.length - 1}
              onClick={() => onChange(move(value, i, i + 1))}
              aria-label="للأسفل"
            >
              <ArrowDown className="size-4" />
            </button>
            <button type="button" className={buttonClass("ghost", "sm", "px-1.5 text-red-700")} onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="حذف">
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className={buttonClass("secondary", "sm")} onClick={() => onChange([...value, ""])} disabled={value.length >= 50}>
        <Plus className="size-4" aria-hidden />
        إضافة {itemLabel}
      </button>
    </fieldset>
  );
}

function ObjectList({
  path,
  label,
  itemLabel,
  value,
  template,
  onChange,
}: {
  path: string[];
  label: string;
  itemLabel: string;
  value: Json[];
  template: Json[];
  onChange: (v: Json[]) => void;
}) {
  const fixed = FIXED_ARRAYS.has(shapePath(path));
  const itemTemplate = template[0] ?? {};
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 text-[13px] font-medium text-ink">
        {label} <span className="font-normal text-muted">({value.length})</span>
      </legend>
      {fixed ? <p className="text-[12.5px] text-muted">عناصر هذه القائمة ثابتة ومرتبطة بتصميم الموقع؛ يمكنك تعديل نصوصها وترتيبها.</p> : null}
      <ul className="space-y-2">
        {value.map((item, i) => (
          <li key={i}>
            <details className="group rounded-xl border border-line bg-paper/40 open:bg-white" open={value.length <= 3}>
              <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
                <span className="grid size-6 shrink-0 place-items-center rounded-md bg-paper-2 text-[12px] tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{previewOf(item) || `${itemLabel} ${i + 1}`}</span>
                <span className="flex shrink-0 gap-0.5" onClick={(e) => e.preventDefault()}>
                  <button type="button" className={buttonClass("ghost", "sm", "px-1.5")} disabled={i === 0} onClick={() => onChange(move(value, i, i - 1))} aria-label="للأعلى">
                    <ArrowUp className="size-4" />
                  </button>
                  <button
                    type="button"
                    className={buttonClass("ghost", "sm", "px-1.5")}
                    disabled={i === value.length - 1}
                    onClick={() => onChange(move(value, i, i + 1))}
                    aria-label="للأسفل"
                  >
                    <ArrowDown className="size-4" />
                  </button>
                  {!fixed ? (
                    <button
                      type="button"
                      className={buttonClass("ghost", "sm", "px-1.5 text-red-700")}
                      onClick={() => onChange(value.filter((_, j) => j !== i))}
                      aria-label={`حذف ${itemLabel} ${i + 1}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  ) : null}
                </span>
              </summary>
              <div className="space-y-4 border-t border-line p-3 sm:p-4">
                <ValueField
                  path={[...path, String(i)]}
                  value={item}
                  template={(template[i] as Json | undefined) ?? itemTemplate}
                  onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))}
                  nested
                />
              </div>
            </details>
          </li>
        ))}
      </ul>
      {!fixed ? (
        <button type="button" className={buttonClass("secondary", "sm")} onClick={() => onChange([...value, blankFrom(itemTemplate)])} disabled={value.length >= 50}>
          <Plus className="size-4" aria-hidden />
          إضافة {itemLabel}
        </button>
      ) : null}
    </fieldset>
  );
}

/** Renders any value following its template's shape. */
export function ValueField({
  path,
  value,
  template,
  onChange,
  nested,
}: {
  path: string[];
  value: Json;
  template: Json;
  onChange: (v: Json) => void;
  nested?: boolean;
}) {
  const key = path[path.length - 1] ?? "";
  const id = `f-${path.join("-")}`;

  if (typeof template === "string") {
    return (
      <TextField
        id={id}
        label={labelFor(key)}
        value={typeof value === "string" ? value : ""}
        template={template}
        onChange={onChange}
        readOnly={key === "id"}
      />
    );
  }

  if (Array.isArray(template)) {
    const list = Array.isArray(value) ? value : [];
    const itemLabel = ITEM_LABELS[key] ?? "عنصر";
    if (template.length === 0 || typeof template[0] === "string") {
      return (
        <StringList
          id={id}
          label={labelFor(key)}
          itemLabel={itemLabel}
          value={list.map((x) => (typeof x === "string" ? x : ""))}
          onChange={(v) => onChange(v)}
        />
      );
    }
    return <ObjectList path={path} label={labelFor(key)} itemLabel={itemLabel} value={list} template={template} onChange={onChange} />;
  }

  if (isObj(template)) {
    const obj = isObj(value) ? value : {};
    const keys = Object.keys(template);
    // Show ids first (read-only), then simple fields, then lists.
    const order = [...keys].sort((a, b) => rank(template[a], a) - rank(template[b], b));
    const body = order.map((k) => (
      <ValueField
        key={k}
        path={[...path, k]}
        value={obj[k] ?? blankFrom(template[k])}
        template={template[k]}
        onChange={(v) => onChange({ ...obj, [k]: v })}
        nested
      />
    ));
    if (!nested || path.length <= 1) return <div className="space-y-4">{body}</div>;
    if (/^\d+$/.test(key)) return <>{body}</>;
    return (
      <fieldset className="space-y-4 rounded-xl border border-line p-3 sm:p-4">
        <legend className="px-1 text-[13px] font-semibold text-ink">{labelFor(key)}</legend>
        {body}
      </fieldset>
    );
  }

  return null;
}

function rank(t: Json, key: string) {
  if (key === "id") return 0;
  if (typeof t === "string") return 1;
  if (isObj(t)) return 2;
  return 3;
}
