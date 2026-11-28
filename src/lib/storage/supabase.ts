import "server-only";
import { createServiceClient } from "@/lib/supabase/admin";
import { supabasePublicUrl } from "@/lib/media";
import type { StorageProvider } from "./index";

export const supabaseStorage: StorageProvider = {
  name: "supabase",

  async createSignedUpload(bucket, path) {
    const { data, error } = await createServiceClient().storage.from(bucket).createSignedUploadUrl(path);
    if (error || !data) throw new Error(error?.message ?? "Could not create upload URL");
    return { uploadUrl: data.signedUrl, token: data.token, mode: "form" };
  },

  async stat(bucket, path) {
    const slash = path.lastIndexOf("/");
    const dir = slash === -1 ? "" : path.slice(0, slash);
    const name = path.slice(slash + 1);
    const { data, error } = await createServiceClient()
      .storage.from(bucket)
      .list(dir, { search: name, limit: 10 });
    if (error || !data) return null;
    const file = data.find((f) => f.name === name);
    if (!file) return null;
    const meta = (file.metadata ?? {}) as { size?: number; mimetype?: string };
    return { size: Number(meta.size ?? 0), contentType: String(meta.mimetype ?? "") };
  },

  async head(bucket, path, bytes) {
    try {
      const res = await fetch(supabasePublicUrl(bucket, path), {
        headers: { Range: `bytes=0-${bytes - 1}` },
        cache: "no-store",
      });
      if (!res.ok) return null;
      const buf = new Uint8Array(await res.arrayBuffer());
      return buf.slice(0, bytes);
    } catch {
      return null;
    }
  },

  async remove(bucket, paths) {
    if (paths.length === 0) return;
    const { error } = await createServiceClient().storage.from(bucket).remove(paths);
    if (error) throw new Error(error.message);
  },
};
