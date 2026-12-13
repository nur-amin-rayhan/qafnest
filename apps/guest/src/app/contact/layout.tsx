import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { safeJsonLdStringify } from "@qafnest/shared/escapeHtml";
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
  const { canonical, alternates } = getSeoAlternates("/contact", lang, resolvedBaseUrl);

  const title =
    lang === "ar"
      ? "تواصل معنا | خدمة عملاء قاف نست لحجز الشاليهات والفلل في السعودية"
      : "Contact Us | QafNest Saudi Arabia Vacation Rentals & Concierge";

  const description =
    lang === "ar"
      ? "تواصل مع فريق قاف نست في الرياض وجدة عبر الهاتف، الواتساب أو البريد الإلكتروني للدعم الفوري وحجوزات الشاليهات والفلل واستضافة الملاك."
      : "Get in touch with QafNest in Riyadh & Jeddah via phone, WhatsApp, or email for instant booking support, chalet inquiries, and host onboarding.";

  const keywords =
    lang === "ar"
      ? "تواصل قاف نست, رقم خدمة عملاء قاف نست, حجز شاليهات الرياض, دعم حجوزات السعودية, استضافة عقارات قاف نست"
      : "contact QafNest, QafNest customer support, Riyadh vacation rental support, Jeddah chalet booking help, host onboarding Saudi Arabia";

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

export default async function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [cookieStore, reqHeaders, cms] = await Promise.all([
    cookies(),
    headers(),
    getServerPublicCmsWorkspace(),
  ]);
  const headerLang = reqHeaders.get("x-qafnest-locale");
  const nonce = reqHeaders.get("x-nonce") || undefined;
  const rawLang = headerLang || cookieStore.get("qafnest_lang")?.value;
  const lang: "ar" | "en" = rawLang === "en" ? "en" : "ar";

  const seo = cms.globals.siteSeo;
  const contact = cms.globals.contactUs;
  const resolvedBaseUrl = (seo?.openGraph?.url?.trim() || baseUrl).replace(/\/+$/, "");
  const phone = contact?.phone?.trim() && !contact.phone.includes("500000000")
    ? contact.phone.trim()
    : "+966 57 670 7709";
  const email = contact?.supportEmail?.trim() || "support@qafnest.com";
  const addressText =
    lang === "ar"
      ? contact?.address?.ar?.trim() || "4056، جدة 22262-7446، المملكة العربية السعودية"
      : contact?.address?.en?.trim() || "4056, Jeddah 22262-7446, Kingdom of Saudi Arabia";

  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: seo?.siteName?.[lang]?.trim() || "QafNest",
    legalName: "Qafnest Establishment",
    taxID: "311864954200003",
    vatID: "311864954200003",
    identifier: "7037051153",
    url: `${resolvedBaseUrl}/${lang}/contact`,
    telephone: phone,
    email,
    address: {
      "@type": "PostalAddress",
      streetAddress: addressText,
      addressLocality: "Jeddah",
      postalCode: "22262-7446",
      addressCountry: "SA",
    },
    areaServed: [
      { "@type": "City", name: "Riyadh" },
      { "@type": "City", name: "Jeddah" },
      { "@type": "City", name: "AlUla" },
      { "@type": "City", name: "Al Khobar" },
      { "@type": "City", name: "Abha" },
      { "@type": "City", name: "Taif" },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(localBusinessJsonLd) }}
      />
      {children}
    </>
  );
}
