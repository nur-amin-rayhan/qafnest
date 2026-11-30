import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { HostTermsView } from "@/components/cms/HostTermsView";
import { getServerHostCmsWorkspace } from "@/lib/cms/serverHostCms";
import {
  DEFAULT_HOST_LOCALE,
  HOST_LANG_COOKIE,
  HOST_LOCALE_HEADER,
  getHostBaseUrl,
  getHostSeoAlternates,
  normalizeHostLocale,
} from "@/lib/hostLocale";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [headerStore, cookieStore, cms] = await Promise.all([
    headers(),
    cookies(),
    getServerHostCmsWorkspace(),
  ]);
  const lang =
    normalizeHostLocale(headerStore.get(HOST_LOCALE_HEADER)) ??
    normalizeHostLocale(cookieStore.get(HOST_LANG_COOKIE)?.value) ??
    DEFAULT_HOST_LOCALE;
  const baseUrl = getHostBaseUrl();
  const alternates = getHostSeoAlternates("/terms", lang, baseUrl);

  const hostTermsPage = cms.legalPages.find((p) => p.slug === "host-terms-of-use");
  const cmsCanonicalRaw = hostTermsPage?.canonicalUrl as string | { en?: string; ar?: string } | undefined;
  const cmsCanonical =
    cmsCanonicalRaw && typeof cmsCanonicalRaw === "object"
      ? cmsCanonicalRaw[lang]?.trim()
      : typeof cmsCanonicalRaw === "string"
        ? (lang === "ar"
            ? cmsCanonicalRaw.trim().replace(/\/en(\/|$)/, "/ar$1")
            : cmsCanonicalRaw.trim().replace(/\/ar(\/|$)/, "/en$1"))
        : "";

  const title =
    hostTermsPage?.metaTitle?.[lang]?.trim() ||
    (lang === "ar"
      ? "شروط استخدام المضيفين والسياسات | أعمال قاف نست"
      : "Host Terms of Use & Policies | QafNest Business");
  const description =
    hostTermsPage?.metaDescription?.[lang]?.trim() ||
    (lang === "ar"
      ? "الشروط والأحكام المنظمة لإدراج العقارات والتحويلات المالية والامتثال لمضيفي قاف نست."
      : "Terms of Use, Ministry of Tourism licensing, SAMA payouts, and data protection policies for QafNest Hosts.");

  return {
    metadataBase: new URL(baseUrl),
    title,
    description,
    alternates: cmsCanonical ? { ...alternates, canonical: cmsCanonical } : alternates,
    robots: { index: true, follow: true },
  };
}

export default async function HostTermsPage() {
  const cms = await getServerHostCmsWorkspace();
  return <HostTermsView initialCms={cms} />;
}
