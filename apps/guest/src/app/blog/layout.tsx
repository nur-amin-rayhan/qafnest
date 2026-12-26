import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { getServerPublicCmsWorkspace } from "@/lib/cms/serverCmsWorkspace";
import { getSeoAlternates } from "@/lib/localization/localeHelper";

export const dynamic = "force-dynamic";

const baseUrl =
  process.env.NEXT_PUBLIC_GUEST_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV === "production" ? "https://qafnest.com" : "http://localhost:3000");

function resolveCanonicalOrigin(candidate?: string | null): string {
  const raw = (candidate || baseUrl).trim().replace(/\/+$/, "");
  if (
    process.env.NODE_ENV === "production" &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(raw)
  ) {
    return "https://qafnest.com";
  }
  return raw || "https://qafnest.com";
}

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
  const resolvedBaseUrl = resolveCanonicalOrigin(seo?.openGraph?.url);
  const { canonical, alternates } = getSeoAlternates("/blog", lang, resolvedBaseUrl);

  const title =
    lang === "ar"
      ? "مدونة قاف نست | أدلة الشاليهات والشقق المخدومة والوجهات في السعودية"
      : "QafNest Journal | Saudi Chalets, Serviced Apartments & Stay Guides";

  const description =
    lang === "ar"
      ? "أدلة ميدانية مفصلة لحجز استراحات وشاليهات الدمام والخبر والهفوف، فلل مكة والطائف وتبوك والعلا، وشاليهات جدة والرياض عبر منصة قاف نست."
      : "In-depth neighborhood stay guides for chalets in Dammam, Al Khobar, Al-Hofuf, Makkah, Taif, Tabuk, AlUla, Jeddah, and Riyadh on QafNest Journal.";

  const keywords =
    lang === "ar"
      ? "مدونة قاف نست, استراحات الدمام, شاليهات في الخبر, شقق مخدومة الدمام, شاليهات للايجار في الهفوف, فلل للايجار في مكة, فلل للايجار تبوك, شاليهات الطائف, شاليهات الرياض"
      : "QafNest blog, chalets in dammam, chalets for rent in khobar, monthly furnished apartments in dammam, chalets in taif, chalets for rent in jeddah, chalets in riyadh";

  const rawOgImage = String(seo?.openGraph?.image || "").trim();
  const journalOgImage =
    rawOgImage && !rawOgImage.includes("images.unsplash.com")
      ? rawOgImage
      : `${resolvedBaseUrl}/images/blog/riyadh-buraidah-abha-villas-banner.jpg`;

  return {
    metadataBase: new URL(resolvedBaseUrl),
    title,
    description,
    keywords,
    alternates: {
      ...alternates,
      canonical,
      types: {
        "application/rss+xml": `${resolvedBaseUrl}/blog/rss.xml`,
      },
    },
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
      alternateLocale: lang === "ar" ? ["en_US"] : ["ar_SA"],
      type: "website",
      images: [
        {
          url: journalOgImage,
          width: 1200,
          height: 675,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [journalOgImage],
    },
  };
}

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
