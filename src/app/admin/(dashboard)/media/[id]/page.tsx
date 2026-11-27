import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { getMedia, getMediaUsage } from "@/lib/data/admin";
import { formatBytes, publicMediaUrl } from "@/lib/media";
import { Card, PageHeader } from "@/components/admin/ui";
import { MediaDetails } from "@/components/admin/MediaDetails";
import { MEDIA_FOLDER_LABELS } from "@/components/admin/lib/labels";
import { formatDateTime } from "@/components/admin/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "تفاصيل الملف" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function MediaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const media = await getMedia(id);
  if (!media) notFound();
  const usage = await getMediaUsage(media);
  const url = publicMediaUrl(media.bucket, media.path);

  const facts: [string, React.ReactNode][] = [
    ["النوع", <span key="t" className="ltr">{media.mime_type}</span>],
    ["الحجم", <span key="s" className="ltr">{formatBytes(media.size_bytes)}</span>],
    ["الأبعاد", media.width && media.height ? <span key="d" className="ltr">{`${media.width} × ${media.height}`}</span> : "غير معروفة"],
    ["المجلد", MEDIA_FOLDER_LABELS[media.folder] ?? media.folder],
    ["تاريخ الرفع", formatDateTime(media.created_at)],
  ];

  return (
    <>
      <Link href="/admin/media" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
        <ArrowRight className="size-4" aria-hidden />
        مكتبة الوسائط
      </Link>
      <PageHeader title={media.alt || "ملف بدون وصف"} />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="grid place-items-center bg-[repeating-conic-gradient(#f1efe9_0%_25%,#fff_0%_50%)] bg-[length:20px_20px] p-3">
              {media.kind === "video" ? (
                <video src={url} controls playsInline preload="metadata" className="max-h-[60vh] w-full rounded-lg bg-ink" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- original file preview
                <img src={url} alt={media.alt ?? ""} className="max-h-[60vh] w-auto max-w-full rounded-lg object-contain" />
              )}
            </div>
          </Card>
          <Card>
            <dl className="divide-y divide-line text-sm">
              {facts.map(([k, v]) => (
                <div key={k} className="flex flex-wrap justify-between gap-2 px-5 py-2.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
        <MediaDetails key={media.id + media.updated_at} media={media} url={url} usage={usage} />
      </div>
    </>
  );
}
