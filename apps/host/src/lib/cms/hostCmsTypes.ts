export interface HostCmsLocalizedText {
  en: string;
  ar: string;
}

export interface HostCmsFaq {
  id: string;
  category?: string;
  portal?: "guest" | "host" | "both";
  question: HostCmsLocalizedText;
  answer: HostCmsLocalizedText;
  enabled: boolean;
  order: number;
  updatedAt?: string;
}

export interface HostCmsLegalPage {
  id: string;
  title: HostCmsLocalizedText;
  slug: string;
  portal?: "guest" | "host" | "both";
  content: HostCmsLocalizedText;
  showSection: boolean;
  metaTitle?: HostCmsLocalizedText;
  metaDescription?: HostCmsLocalizedText;
  canonicalUrl?: string;
  updatedAt?: string;
}

export interface HostCmsContactUs {
  phone?: string;
  address?: HostCmsLocalizedText;
  supportEmail?: string;
  generalEmail?: string;
  businessEmail?: string;
  facebook?: string;
  instagram?: string;
  whatsapp?: string;
}

export interface HostCmsWorkspace {
  faqs: HostCmsFaq[];
  legalPages: HostCmsLegalPage[];
  contactUs?: HostCmsContactUs;
}

export function sanitizeHostCmsHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}
