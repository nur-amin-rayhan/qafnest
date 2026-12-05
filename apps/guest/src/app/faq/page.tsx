import React from "react";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { safeJsonLdStringify } from "@qafnest/shared/escapeHtml";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import { getServerPublicCmsWorkspace } from "@/lib/cms/serverCmsWorkspace";
import { getSeoAlternates } from "@/lib/localization/localeHelper";
import FaqMasterContainer from "@/components/faq/FaqMasterContainer";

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
  const { canonical, alternates } = getSeoAlternates("/faq", lang, resolvedBaseUrl);

  const title =
    lang === "ar"
      ? "مركز المساعدة والأسئلة الشائعة | قاف نست"
      : "Help Center & Frequently Asked Questions | QafNest";

  const description =
    lang === "ar"
      ? "إجابات واضحة وشاملة للضيوف والمضيفين حول الحجوزات، الدخول الذاتي، سياسات الإلغاء والضمان، والمدفوعات المعتمدة في قاف نست."
      : "Clear, instant answers for Guests and Hosts regarding verified reservations, smart locks, cancellation tiers, and electronic payments on QafNest.";

  const keywords =
    lang === "ar"
      ? "الأسئلة الشائعة قاف نست, حجز شاليهات السعودية, سياسة الإلغاء قاف نست, الدخول الذاتي, تقسيط تابي وتمارا, شروط استضافة الملاك"
      : "QafNest FAQ, Saudi chalet booking help, smart lock check-in, cancellation policy QafNest, Tabby Tamara vacation rental";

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
      siteName: "QafNest",
      locale: lang === "ar" ? "ar_SA" : "en_US",
      type: "website",
    },
  };
}

export default async function FaqPage() {
  const [cookieStore, reqHeaders, cms] = await Promise.all([
    cookies(),
    headers(),
    getServerPublicCmsWorkspace(),
  ]);
  const headerLang = reqHeaders.get("x-qafnest-locale");
  const nonce = reqHeaders.get("x-nonce") || undefined;
  const rawLang = headerLang || cookieStore.get("qafnest_lang")?.value;
  const lang: "ar" | "en" = rawLang === "en" ? "en" : "ar";

  const faqEntities = (cms.faqs || [])
    .filter((f) => f && (f.question?.[lang] || f.question?.en) && (f.answer?.[lang] || f.answer?.en))
    .slice(0, 25)
    .map((f) => ({
      "@type": "Question",
      name: (f.question?.[lang] || f.question?.en || "").trim(),
      acceptedAnswer: {
        "@type": "Answer",
        text: (f.answer?.[lang] || f.answer?.en || "").trim(),
      },
    }));

  const faqJsonLd =
    faqEntities.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqEntities,
        }
      : null;

  return (
    <div className="min-h-screen bg-[#FAFAFC] dark:bg-[#07060A] text-slate-900 dark:text-slate-100 flex flex-col justify-between selection:bg-[#4F2396]/20 scroll-smooth">
      {faqJsonLd && (
        <script
          type="application/ld+json"
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(faqJsonLd) }}
        />
      )}
      <Navbar />
      <FaqMasterContainer initialCms={cms} />
      <Footer />
    </div>
  );
}
