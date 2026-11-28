import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import type { SiteSettings } from "@/lib/content/types";
import type { PublicProject } from "@/lib/types";
import { whatsappOptions } from "@/lib/whatsapp";
import { hostOf, pad2 } from "@/lib/utils";
import { BrowserFrame, Pill, PhoneFrame, WhatsAppButton } from "./primitives";
import { Reveal } from "./Reveal";

/** Full project case page. Also used by the admin project preview. */
export function ProjectDetail({ project, settings }: { project: PublicProject; settings: SiteSettings }) {
  const wa = whatsappOptions(settings, "projects");
  const desktop = project.images.filter((i) => i.device !== "mobile");
  const mobile = project.images.filter((i) => i.device === "mobile");
  const host = hostOf(project.liveUrl);

  return (
    <main id="main">
      <section className="pb-16 pt-10 sm:pb-24 sm:pt-16">
        <div className="container-x">
          <Link href="/#work" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-ink">
            <ArrowRight className="size-4" /> كل الأعمال
          </Link>
          <div className="mt-8 grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <Pill>{project.categoryLabel}</Pill>
              <h1 className="mt-5 font-display text-4xl leading-[1.2] sm:text-6xl">{project.title}</h1>
              {project.summary && <p className="mt-5 max-w-2xl text-lg leading-8 text-muted sm:text-xl sm:leading-9">{project.summary}</p>}
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-sm font-medium text-paper transition hover:bg-ink-2"
                >
                  زيارة الموقع <ExternalLink className="size-4" />
                </a>
              )}
              <WhatsAppButton options={wa} label="أريد موقعاً مشابهاً" placement="project-detail" />
            </div>
          </div>
          <Reveal className="mt-14" y={30}>
            <BrowserFrame image={project.cover} host={host ?? project.title} priority sizes="100vw" />
          </Reveal>
        </div>
      </section>

      {(project.description || project.features.length > 0) && (
        <section className="bg-paper-2 py-20 sm:py-28">
          <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
            <div>
              <p className="text-sm text-muted">عن المشروع</p>
              {project.description && <p className="mt-4 text-lg leading-9">{project.description}</p>}
              {project.technologies.length > 0 && (
                <div className="mt-8">
                  <p className="mb-3 text-sm text-muted">التقنيات المستخدمة</p>
                  <div className="flex flex-wrap gap-2">
                    {project.technologies.map((t) => (
                      <Pill key={t} className="ltr bg-paper">
                        {t}
                      </Pill>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {project.features.length > 0 && (
              <div>
                <p className="text-sm text-muted">ما تم تنفيذه</p>
                <ol className="mt-4 grid gap-3 sm:grid-cols-2">
                  {project.features.map((f, i) => (
                    <li key={f.title} className="rounded-2xl border border-line bg-paper p-5">
                      <span className="font-display text-sm text-accent ltr">{pad2(i + 1)}</span>
                      <h2 className="mt-2 font-display text-lg">{f.title}</h2>
                      {f.description && <p className="mt-1.5 text-[0.93rem] leading-7 text-muted">{f.description}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </section>
      )}

      {(desktop.length > 1 || mobile.length > 0) && (
        <section className="py-20 sm:py-28">
          <div className="container-x">
            <h2 className="font-display text-3xl sm:text-4xl">صور من المشروع</h2>
            {desktop.length > 0 && (
              <div className="mt-10 grid gap-8 md:grid-cols-2">
                {desktop.map((im) => (
                  <Reveal key={im.id}>
                    <figure>
                      <BrowserFrame image={im} host={host} sizes="(min-width: 768px) 50vw, 100vw" />
                      {im.caption && <figcaption className="mt-3 text-sm text-muted">{im.caption}</figcaption>}
                    </figure>
                  </Reveal>
                ))}
              </div>
            )}
            {mobile.length > 0 && (
              <div className="no-scrollbar -mx-4 mt-14 flex gap-6 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-4">
                {mobile.map((im) => (
                  <figure key={im.id} className="w-[58vw] shrink-0 sm:w-auto">
                    <PhoneFrame image={im} sizes="(min-width: 1024px) 22vw, 58vw" />
                    {im.caption && <figcaption className="mt-3 text-center text-sm text-muted">{im.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <section className="pb-24">
        <div className="container-x">
          <div className="grid items-center gap-6 rounded-[2rem] bg-ink p-8 text-paper sm:p-12 lg:grid-cols-[1fr_auto]">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl">هل تريد موقعاً مصمماً لنشاطك؟</h2>
              <p className="mt-2 text-muted-on-ink">كل مشروع نصممه حسب احتياجات صاحبه — أخبرنا عن نشاطك.</p>
            </div>
            <WhatsAppButton options={wa} label="ناقش مشروعك على واتساب" placement="project-detail-bottom" size="lg" />
          </div>
        </div>
      </section>
    </main>
  );
}
