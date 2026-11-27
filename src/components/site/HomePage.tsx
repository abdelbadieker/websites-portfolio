import type { SiteData } from "@/lib/types";
import { Hero } from "./sections/Hero";
import { Projects } from "./sections/Projects";
import { Services } from "./sections/Services";
import { Capabilities } from "./sections/Capabilities";
import { Identity } from "./sections/Identity";
import { Customizer } from "./sections/Customizer";
import { Process } from "./sections/Process";
import { VideoSection } from "./sections/VideoSection";
import { Why } from "./sections/Why";
import { Faq } from "./sections/Faq";
import { FinalCta } from "./sections/FinalCta";
import { Contact } from "./sections/Contact";

/** Public homepage. Also rendered by /admin/preview with draft data. */
export function HomePage({ data }: { data: SiteData }) {
  return (
    <main id="main">
      <Hero data={data} />
      <Projects data={data} />
      <Services data={data} />
      <Capabilities copy={data.content.capabilities} />
      <Identity data={data} />
      <Customizer copy={data.content.customizer} />
      <Process data={data} />
      <VideoSection data={data} />
      <Why data={data} />
      <Faq data={data} />
      <div className="py-6 sm:py-10">
        <FinalCta data={data} />
      </div>
      <Contact data={data} />
    </main>
  );
}
