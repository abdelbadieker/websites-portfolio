"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CLIENT_LIMITS } from "@/lib/upload-client";
import { MEDIA_FOLDERS, type MediaFolder } from "@/lib/types";
import { Dropzone, UploadList, useUploadQueue } from "./uploads";
import { useToast } from "./Providers";
import { MEDIA_FOLDER_LABELS } from "./lib/labels";
import { inputClass } from "./ui";
import { cn } from "./lib/format";

export function MediaUploadPanel({ defaultFolder = "general" }: { defaultFolder?: MediaFolder }) {
  const router = useRouter();
  const toast = useToast();
  const [folder, setFolder] = useState<MediaFolder>(defaultFolder === "video" ? "general" : defaultFolder);
  const uploads = useUploadQueue({
    bucket: "images",
    folder,
    onAllDone: (done) => {
      toast(done.length === 1 ? "تم رفع الصورة" : `تم رفع ${done.length} صور`);
      router.refresh();
    },
  });

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label htmlFor="upload-folder" className="text-[13px] font-medium">
          حفظ في مجلد:
        </label>
        <select
          id="upload-folder"
          value={folder}
          onChange={(e) => setFolder(e.target.value as MediaFolder)}
          className={cn(inputClass, "w-auto py-1.5")}
          disabled={uploads.busy}
        >
          {MEDIA_FOLDERS.filter((f) => f !== "video").map((f) => (
            <option key={f} value={f}>
              {MEDIA_FOLDER_LABELS[f]}
            </option>
          ))}
        </select>
      </div>
      <Dropzone
        accept={CLIENT_LIMITS.images.accept}
        onFiles={uploads.addFiles}
        title="اسحب الصور هنا أو اخترها من جهازك"
        hint={`JPG، PNG، WebP، AVIF، GIF، ICO — حتى ${CLIENT_LIMITS.images.maxMB} MB للصورة. الفيديو يُرفع من صفحة «إدارة الفيديو التعريفي».`}
        compact
      />
      <UploadList items={uploads.items} onCancel={uploads.cancel} onClear={uploads.clearFinished} />
    </div>
  );
}
