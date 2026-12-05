import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { getServerPublicCmsWorkspace } from "@/lib/cms/serverCmsWorkspace";
import { getSeoAlternates } from "@/lib/localization/localeHelper";
import { ECOSYSTEM_URLS } from "@qafnest/shared";

const baseUrl = ECOSYSTEM_URLS.guest;

export async function generateMetadata(): Promise<Metadata> {
  const [cookieStore, reqHeaders, cms] = await Promise.all([
    cookies(),
    headers(),
    getServerPublicCmsWorkspace(),
  ]);
  const headerLang = reqHeaders.get("x-qafnest-locale");
  const rawLang = headerLang || cookieStore.get("qafnest_lang")?.value;
  const lang: "ar" | "en" = rawLang === "en" ? "en" : "ar";
  const seo = cms.globals.siteSeo;
  const resolvedBaseUrl = seo?.openGraph?.url?.trim() || baseUrl;
  const { canonical, alternates } = getSeoAlternates("/search", lang, resolvedBaseUrl);

  const title =
    lang === "ar"
      ? "البحث عن شاليهات وفلل ومزارع في السعودية | قاف نست"
      : "Search Chalets, Villas & Stays in Saudi Arabia | QAFNEST";

  const description =
    lang === "ar"
      ? "ابحث عن أفضل الشاليهات، الفلل الخاصة، المخيمات والمزارع في الرياض، جدة، العلا، أبها والطائف مع دخول ذاتي وتقسيط تابي وتمارا."
      : "Search luxury chalets, private villas, desert camps and farms in Riyadh, Jeddah, AlUla, Abha and Taif with smart lock access.";

  const keywords =
    lang === "ar"
      ? "بحث شاليهات السعودية, شاليهات الرياض بمسبح خاص, فلل جدة, استراحات الخبر والدمام, مخيمات العلا, شاليهات أبها والطائف"
      : "search chalets Saudi Arabia, Riyadh private pool chalets, Jeddah villas, Al Khobar resorts, AlUla desert camps, Abha Taif stays";

  return {
    metadataBase: new URL(resolvedBaseUrl),
    title,
    description,
    keywords,
    alternates,
    robots: {
      index: !seo?.robots?.noIndex,
      follow: !seo?.robots?.noFollow,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: seo?.siteName?.[lang]?.trim() || "QafNest",
      locale: lang === "ar" ? "ar_SA" : "en_US",
      type: "website",
      ...(seo?.openGraph?.image ? { images: [{ url: seo.openGraph.image }] } : {}),
    },
  };
}

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
