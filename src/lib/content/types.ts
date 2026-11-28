// Shape of the editable website copy (site_config.key = 'content') and
// settings (site_config.key = 'settings'). Defaults live in ./defaults.ts.
// Admin editors and the public site both use these types — keep them in sync.

export type ServiceId = "identity" | "domain" | "website" | "customization" | "advanced";
export type CapabilityGroupId = "business" | "ecommerce" | "restaurant" | "services" | "advanced";
export type CustomizerCategoryId = "restaurant" | "ecommerce" | "services" | "real-estate" | "business";
export type IdentityStepId = "logo" | "brand" | "colors" | "design" | "domain" | "development" | "launch";

export interface TitledText {
  title: string;
  description: string;
}

export interface SectionHeading {
  eyebrow: string;
  title: string;
  subtitle: string;
}

export interface SiteContent {
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    whatsappCta: string;
    highlights: string[];
  };
  projects: SectionHeading & {
    experienceNote: string;
    emptyText: string;
    afterCtaTitle: string;
    afterCtaText: string;
    afterCtaButton: string;
  };
  services: SectionHeading & {
    items: Array<{ id: ServiceId; title: string; description: string; points: string[] }>;
  };
  capabilities: SectionHeading & {
    note: string;
    groups: Array<{
      id: CapabilityGroupId;
      title: string;
      description: string;
      features: Array<{ id: string; title: string; what: string; benefit: string }>;
    }>;
  };
  identity: SectionHeading & {
    steps: Array<{ id: IdentityStepId; title: string; description: string }>;
  };
  domain: SectionHeading & {
    examples: string[];
    steps: TitledText[];
    ownership: TitledText;
    pricingNote: string;
  };
  customizer: SectionHeading & {
    disclaimer: string;
    categories: Array<{
      id: CustomizerCategoryId;
      label: string;
      sampleName: string;
      tagline: string;
      sections: string[];
      features: string[];
    }>;
  };
  process: SectionHeading & {
    steps: Array<{ title: string; description: string; deliverables: string[] }>;
  };
  video: SectionHeading & {
    placeholderTitle: string;
    placeholderText: string;
  };
  why: SectionHeading & {
    items: TitledText[];
  };
  about: {
    eyebrow: string;
    title: string;
    text: string;
  };
  faq: {
    eyebrow: string;
    title: string;
    items: Array<{ q: string; a: string }>;
  };
  finalCta: {
    title: string;
    text: string;
    button: string;
    whatsappButton: string;
  };
  contact: SectionHeading & {
    formTitle: string;
    successTitle: string;
    successText: string;
    privacyNote: string;
  };
  footer: {
    tagline: string;
    note: string;
  };
  seo: {
    title: string;
    description: string;
    keywords: string[];
  };
}

export interface WhatsAppMessages {
  floating: string;
  hero: string;
  projects: string;
  final: string;
  contact: string;
  services: string;
}

/** One WhatsApp line. The first valid contact is the primary one. */
export interface WhatsAppContact {
  label: string; // e.g. «المبيعات» or a person's name (optional)
  number: string; // international format, digits only, e.g. 2135XXXXXXXX
}

export interface SiteSettings {
  brandName: string;
  brandTagline: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  whatsappContacts: WhatsAppContact[]; // first = primary
  whatsappMessages: WhatsAppMessages;
  email: string;
  phone: string;
  location: string;
  socials: {
    instagram: string;
    facebook: string;
    tiktok: string;
    linkedin: string;
    behance: string;
    youtube: string;
  };
  portfolioUrl: string;
  colors: {
    primary: string; // accent used for CTAs, highlights
    ink: string; // dark surfaces / text
    paper: string; // light background
  };
  footerText: string;
}
