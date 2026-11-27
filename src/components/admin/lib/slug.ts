// Slug helpers shared by the project form (client) and project actions (server).
export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** True when the text contains Latin letters/digits and no Arabic letters. */
export function isLatinText(text: string): boolean {
  return /[a-z0-9]/i.test(text) && !/[؀-ۿݐ-ݿࢠ-ࣿ]/.test(text);
}

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80)
    .replace(/-+$/g, "");
}
