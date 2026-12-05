import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { safeJsonLdStringify } from "@qafnest/shared/escapeHtml";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import { getServerPublicCmsWorkspace } from "@/lib/cms/serverCmsWorkspace";
import {
  getLocalizedCityName,
  getSeoAlternates,
  localizePath,
} from "@/lib/localization/localeHelper";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const baseUrl =
  process.env.NEXT_PUBLIC_GUEST_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV === "production" ? "https://qafnest.com" : "http://localhost:3000");

const CITY_SEO_CONTENT: Record<
  string,
  {
    keywordsAr: string;
    keywordsEn: string;
    introAr: string;
    introEn: string;
    highlightsAr: string[];
    highlightsEn: string[];
  }
> = {
  riyadh: {
    keywordsAr: "شاليهات الرياض, فلل للايجار اليومي الرياض, استراحات الرياض, شاليهات بمسبح خاص الرياض, شاليهات العمارية, شاليهات الدرعية",
    keywordsEn: "chalets in Riyadh, luxury villas Riyadh, daily rental Riyadh, private pool chalets Riyadh, Al-Ammariyah chalets, Diriyah stays",
    introAr: "اكتشف أفخم الشاليهات والفلل الخاصة والاستراحات العائلية في الرياض—من حي النرجس والملقا إلى منتجعات العمارية والدرعية، مع دخول ذاتي ذكي وتقسيط تابي وتمارا.",
    introEn: "Discover luxury chalets, private pool villas, and family estates across Riyadh—from Al-Narjis and Al-Malqa to Al-Ammariyah and Diriyah, with smart-lock check-in and Tabby/Tamara installments.",
    highlightsAr: ["شاليهات بمسبح خاص ومدفأ في شمال الرياض", "مزارع ومنتجعات العمارية والدرعية", "شقق مخدومة قريبة من كافد وموسم الرياض"],
    highlightsEn: ["Private & heated pool chalets in North Riyadh", "Heritage farms & desert retreats in Al-Ammariyah and Diriyah", "Serviced apartments near KAFD & Riyadh Season venues"],
  },
  jeddah: {
    keywordsAr: "شاليهات جدة, شاليهات ابحر جدة, فلل للايجار جدة, منتجعات جدة الخاصة, شاليهات مطلة على البحر جدة",
    keywordsEn: "chalets in Jeddah, Obhur chalets, beachfront villas Jeddah, private resorts Jeddah, Red Sea vacation rentals",
    introAr: "احجز أرقى الشاليهات البحرية والفلل الخاصة في جدة وأبحر الشمالية والجنوبية، بإطلالات مباشرة على البحر الأحمر وخصوصية تامة للعائلات.",
    introEn: "Book beachfront chalets and private villas in Jeddah, North & South Obhur, featuring Red Sea views, private pools, and complete family privacy.",
    highlightsAr: ["شاليهات مطلة على البحر في أبحر الشمالية", "فلل عائلية خاصة قرب الكورنيش", "حجز فوري ودخول ذاتي بدون تعقيد"],
    highlightsEn: ["Sea-view chalets in North Obhur", "Private family villas near Jeddah Corniche", "Instant booking with seamless smart-lock access"],
  },
  alula: {
    keywordsAr: "مخيمات العلا, منتجعات العلا, شاليهات العلا, سكن في العلا, قباب العلا الفلكية",
    keywordsEn: "AlUla glamping, desert camps AlUla, luxury stays AlUla, AlUla resorts, stargazing domes AlUla",
    introAr: "عش تجربة استثنائية بين جبال العلا وتكويناتها الصخرية الساحرة في مخيمات صحراوية فاخرة وقباب فلكية ومزارع تراثية مجهزة بالكامل.",
    introEn: "Experience the dramatic canyons of AlUla in luxury desert camps, stargazing domes, and heritage oasis farms curated for unforgettable stays.",
    highlightsAr: ["مخيمات وقباب فلكية وسط صحراء العلا", "إقامات قريبة من البلدة القديمة وواحة العلا", "خصوصية عالية وتجارب ضيافة سعودية أصيلة"],
    highlightsEn: ["Luxury desert camps & stargazing domes", "Stays near AlUla Old Town and Oasis", "High privacy with authentic Saudi hospitality"],
  },
  khobar: {
    keywordsAr: "شاليهات الخبر, شاليهات نصف القمر, استراحات الخبر, فلل للايجار الخبر, منتجعات الشرقية",
    keywordsEn: "chalets in Khobar, Half Moon Bay chalets, Al Khobar private villas, Eastern Province resorts",
    introAr: "استمتع بعطلة ساحلية هادئة في الخبر وشاطئ نصف القمر مع تشكيلة مختارة من الشاليهات البحرية والفلل العائلية الحديثة.",
    introEn: "Unwind on the Arabian Gulf coast with curated chalets and modern family villas in Al Khobar and Half Moon Bay.",
    highlightsAr: ["شاليهات شاطئ نصف القمر بمسبح خاص", "فلل حديثة قرب كورنيش الخبر", "خيارات دفع مرنة وتقسيط بدون فوائد"],
    highlightsEn: ["Half Moon Bay chalets with private pools", "Modern villas near Al Khobar Corniche", "Flexible interest-free installment options"],
  },
};

const SUPPORTED_CITY_SLUGS = new Set([
  "riyadh",
  "jeddah",
  "alula",
  "khobar",
  "abha",
  "taif",
  "mecca",
  "dammam",
  "alhafuf",
  "tabuk",
  "buraidah",
  "madinah",
  "diriyah",
  "yanbu",
  "hail",
]);

interface PageProps {
  params: { city: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [cookieStore, reqHeaders, cms] = await Promise.all([
    cookies(),
    headers(),
    getServerPublicCmsWorkspace(),
  ]);

  const headerLang = reqHeaders.get("x-qafnest-locale");
  const rawLang = headerLang || cookieStore.get("qafnest_lang")?.value;
  const lang: "ar" | "en" = rawLang === "en" ? "en" : "ar";

  const citySlug = decodeURIComponent(params.city || "").trim().toLowerCase();
  const cmsCity = cms.destinations.find((d) => d.city?.trim().toLowerCase() === citySlug);
  const cityName = cmsCity?.name?.[lang]?.trim() || getLocalizedCityName(citySlug, lang);

  const seo = cms.globals.siteSeo;
  const resolvedBaseUrl = seo?.openGraph?.url?.trim() || baseUrl;
  const { canonical, alternates } = getSeoAlternates(`/stays/${citySlug}`, lang, resolvedBaseUrl);

  const cityContent = CITY_SEO_CONTENT[citySlug];
  const title =
    lang === "ar"
      ? `شاليهات وفلل للايجار في ${cityName} | احجز عبر قاف نست`
      : `Best Chalets, Villas & Stays in ${cityName} | QafNest`;

  const description =
    lang === "ar"
      ? cityContent?.introAr ||
        `احجز أفضل الشاليهات والفلل الخاصة والمزارع في ${cityName} عبر قاف نست مع دخول ذاتي ذكي وتقسيط تابي وتمارا.`
      : cityContent?.introEn ||
        `Book verified luxury chalets, private villas, and farms in ${cityName} on QafNest with smart-lock check-in and interest-free installments.`;

  const keywords =
    lang === "ar"
      ? cityContent?.keywordsAr ||
        `شاليهات ${cityName}, فلل للايجار ${cityName}, استراحات ${cityName}, حجز شاليهات ${cityName}, قاف نست`
      : cityContent?.keywordsEn ||
        `chalets in ${cityName}, villas in ${cityName}, vacation rental ${cityName}, daily stays ${cityName}, QafNest`;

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
      ...(cmsCity?.image ? { images: [{ url: cmsCity.image }] } : seo?.openGraph?.image ? { images: [{ url: seo.openGraph.image }] } : {}),
    },
  };
}

export default async function CityStaysPage({ params }: PageProps) {
  const citySlug = decodeURIComponent(params.city || "").trim().toLowerCase();
  const [cookieStore, reqHeaders, cms] = await Promise.all([
    cookies(),
    headers(),
    getServerPublicCmsWorkspace(),
  ]);

  const cmsCity = cms.destinations.find(
    (d) => d.enabled !== false && d.city?.trim().toLowerCase() === citySlug
  );
  if (!SUPPORTED_CITY_SLUGS.has(citySlug) && !cmsCity) {
    notFound();
  }

  const headerLang = reqHeaders.get("x-qafnest-locale");
  const nonce = reqHeaders.get("x-nonce") || undefined;
  const rawLang = headerLang || cookieStore.get("qafnest_lang")?.value;
  const lang: "ar" | "en" = rawLang === "en" ? "en" : "ar";

  const cityName = cmsCity?.name?.[lang]?.trim() || getLocalizedCityName(citySlug, lang);
  const seo = cms.globals.siteSeo;
  const resolvedBaseUrl = (seo?.openGraph?.url?.trim() || baseUrl).replace(/\/+$/, "");
  const cityContent = CITY_SEO_CONTENT[citySlug];

  const intro =
    lang === "ar"
      ? cityContent?.introAr ||
        `استعرض أفضل الشاليهات والفلل الخاصة والمزارع المعتمدة في ${cityName} واحجز إقامتك الفاخرة بخطوات سريعة مع دخول ذاتي ذكي.`
      : cityContent?.introEn ||
        `Browse verified luxury chalets, private villas, and farms in ${cityName} and book instantly with smart-lock check-in.`;

  const highlights =
    lang === "ar"
      ? cityContent?.highlightsAr || [
          `شاليهات وفلل بمسبح خاص في ${cityName}`,
          "دخول ذاتي ذكي على مدار الساعة",
          "خيارات تقسيط ميسرة عبر تابي وتمارا",
        ]
      : cityContent?.highlightsEn || [
          `Private pool chalets & villas in ${cityName}`,
          "24/7 smart-lock self check-in",
          "Interest-free installments with Tabby & Tamara",
        ];

  let propertyCount = 0;
  try {
    const supabase = await createClient();
    const { count } = await supabase
      .from("properties")
      .select("id", { count: "exact", head: true })
      .ilike("city", `%${citySlug}%`)
      .or("status.eq.approved,is_approved.eq.true");
    propertyCount = count || 0;
  } catch {
    propertyCount = 0;
  }

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: lang === "ar" ? "الرئيسية" : "Home",
        item: `${resolvedBaseUrl}/${lang}`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: lang === "ar" ? "البحث" : "Search",
        item: `${resolvedBaseUrl}/${lang}/search`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: cityName,
        item: `${resolvedBaseUrl}/${lang}/stays/${citySlug}`,
      },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name:
          lang === "ar"
            ? `كيف أحجز شاليه أو فيلا في ${cityName} عبر قاف نست؟`
            : `How do I book a chalet or villa in ${cityName} on QafNest?`,
        acceptedAnswer: {
          "@type": "Answer",
          text:
            lang === "ar"
              ? `اختر العقار المناسب في ${cityName}، حدد تواريخ الإقامة، وأكمل الحجز إلكترونياً عبر مدى أو البطاقة الائتمانية أو بالتقسيط مع تابي وتمارا.`
              : `Select your preferred stay in ${cityName}, pick your check-in dates, and book online using Mada, credit card, or interest-free Tabby and Tamara installments.`,
        },
      },
      {
        "@type": "Question",
        name:
          lang === "ar"
            ? `هل تتوفر ميزة الدخول الذاتي لعقارات ${cityName}؟`
            : `Do properties in ${cityName} offer smart-lock self check-in?`,
        acceptedAnswer: {
          "@type": "Answer",
          text:
            lang === "ar"
              ? `نعم، توفر العديد من الشاليهات والفلل في ${cityName} خدمة الدخول الذاتي عبر الأقفال الذكية لخصوصية ومرونة كاملة.`
              : `Yes, most verified chalets and villas in ${cityName} feature smart-lock self check-in for seamless 24/7 arrival and full privacy.`,
        },
      },
    ],
  };

  const otherCities = ["riyadh", "jeddah", "alula", "khobar", "abha", "taif"].filter(
    (c) => c !== citySlug
  );

  return (
    <div className="min-h-screen bg-[#FAFAFC] dark:bg-[#07060A] text-slate-900 dark:text-slate-100 flex flex-col justify-between">
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(faqJsonLd) }}
      />
      <Navbar />
      <main className="max-w-5xl mx-auto w-full px-6 pt-32 pb-20 space-y-10">
        <section className="space-y-4">
          <p className="text-sm font-medium text-violet-600 dark:text-violet-400">
            {lang === "ar" ? "وجهات قاف نست المعتمدة" : "QafNest Verified Destinations"}
          </p>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight">
            {lang === "ar"
              ? `شاليهات وفلل فاخرة في ${cityName}`
              : `Luxury Chalets & Private Villas in ${cityName}`}
          </h1>
          <p className="text-base md:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
            {intro}
          </p>
          {propertyCount > 0 && (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {lang === "ar"
                ? `${propertyCount} عقار متاح ومعتمد في ${cityName}`
                : `${propertyCount} verified properties available in ${cityName}`}
            </p>
          )}
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href={localizePath(`/search?city=${encodeURIComponent(citySlug)}`, lang)}
              className="inline-flex items-center justify-center rounded-xl bg-violet-600 hover:bg-violet-700 text-white px-6 py-3 text-sm font-semibold transition"
            >
              {lang === "ar" ? `تصفح عقارات ${cityName}` : `Browse Stays in ${cityName}`}
            </Link>
            <Link
              href={localizePath("/contact", lang)}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-white/15 px-6 py-3 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/5 transition"
            >
              {lang === "ar" ? "استفسر عن الحجز" : "Concierge Support"}
            </Link>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 p-6 md:p-8 space-y-4">
          <h2 className="text-xl font-bold">
            {lang === "ar"
              ? `لماذا تحجز إقامتك في ${cityName} عبر قاف نست؟`
              : `Why Book Your Stay in ${cityName} with QafNest?`}
          </h2>
          <ul className="space-y-2 text-slate-700 dark:text-slate-300 list-disc list-inside">
            {highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold">
            {lang === "ar" ? "وجهات أخرى في المملكة" : "Explore Other Saudi Destinations"}
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {otherCities.map((c) => (
              <Link
                key={c}
                href={localizePath(`/stays/${c}`, lang)}
                className="rounded-full border border-slate-200 dark:border-white/15 px-4 py-2 text-sm hover:border-violet-500 transition"
              >
                {getLocalizedCityName(c, lang)}
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
