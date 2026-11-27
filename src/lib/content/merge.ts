// Shape-preserving merge: takes untrusted/stored JSON and returns an object
// with exactly the structure of `template` (the defaults). Unknown keys are
// dropped, wrong types fall back to defaults, strings are trimmed and capped.
// Arrays follow the template's first element as the item shape.
//
// Used both when READING stored config (robust to schema evolution) and when
// SAVING admin edits (server-side sanitisation).

const MAX_STRING = 5000;

type Json = unknown;

function isPlainObject(v: Json): v is Record<string, Json> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function conform<T>(template: T, input: Json, opts: { keepArrayLength?: boolean } = {}): T {
  return walk(template as Json, input, opts) as T;
}

function walk(template: Json, input: Json, opts: { keepArrayLength?: boolean }): Json {
  if (typeof template === "string") {
    return typeof input === "string" ? input.trim().slice(0, MAX_STRING) : template;
  }
  if (typeof template === "number") {
    return typeof input === "number" && Number.isFinite(input) ? input : template;
  }
  if (typeof template === "boolean") {
    return typeof input === "boolean" ? input : template;
  }
  if (template === null) {
    // nullable string fields (e.g. logoUrl)
    if (input === null || input === undefined) return null;
    return typeof input === "string" ? input.trim().slice(0, MAX_STRING) || null : null;
  }
  if (Array.isArray(template)) {
    if (!Array.isArray(input)) return template;
    const itemTemplate = template[0];
    if (itemTemplate === undefined) return [];
    const items = input.slice(0, 50).map((item, i) => walk(template[i] ?? itemTemplate, item, opts));
    return items;
  }
  if (isPlainObject(template)) {
    const src = isPlainObject(input) ? input : {};
    const out: Record<string, Json> = {};
    for (const key of Object.keys(template)) {
      out[key] = walk(template[key], src[key], opts);
    }
    return out;
  }
  return template;
}
