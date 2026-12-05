import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { getServerPublicCmsWorkspace } from "@/lib/cms/serverCmsWorkspace";
import { getSeoAlternates } from "@/lib/localization/localeHelper";

export const dynamic = "force-dynamic";

const baseUrl =
  process.env.NEXT_PUBLIC_GUEST_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV === "production" ? "https://qafnest.com" : "http://localhost:3000");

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
  const { canonical, alternates } = getSeoAlternates("/blog", lang, resolvedBaseUrl);

  const title =
    lang === "ar"
      ? "مدونة قاف نست | أدلة السفر وأفضل الشاليهات والوجهات في السعودية"
      : "QafNest Journal | Saudi Travel Guides, Chalets & Local Insights";

  const description =
    lang === "ar"
      ? "اكتشف أفضل الوجهات السياحية، أدلة الإقامة في الرياض وجدة والعلا وأبها، ونصائح المضيفين لزيادة العائد عبر منصة قاف نست."
      : "Explore curated Saudi travel guides, neighborhood stay tips in Riyadh, Jeddah, AlUla & Abha, and host revenue strategies on QafNest Journal.";

  const keywords =
    lang === "ar"
      ? "مدونة قاف نست, دليل السياحة السعودية, أفضل شاليهات الرياض, السكن في العلا, شاليهات جدة للعوائل, نصائح مضيفي بيوت العطلات"
      : "QafNest blog, Saudi Arabia travel guide, best chalets in Riyadh, AlUla accommodation guide, Jeddah family resorts, Saudi vacation rental tips";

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

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
