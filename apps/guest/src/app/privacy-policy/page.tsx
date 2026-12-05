import React from "react";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import StandalonePolicyChapterView from "@/components/policies/StandalonePolicyChapterView";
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

  const rawLang = reqHeaders.get("x-qafnest-locale") || cookieStore.get("qafnest_lang")?.value;
  const lang: "ar" | "en" = rawLang === "en" ? "en" : "ar";

  const seo = cms.globals.siteSeo;
  const resolvedBaseUrl = seo?.openGraph?.url?.trim() || baseUrl;
  const { canonical, alternates } = getSeoAlternates("/privacy-policy", lang, resolvedBaseUrl);

  const title =
    lang === "ar"
      ? "سياسة الخصوصية وحماية البيانات | قاف نست"
      : "Privacy Policy & Data Protection | QafNest";

  const description =
    lang === "ar"
      ? "سياسة الخصوصية الرسمية لمنصة قاف نست وفق نظام حماية البيانات الشخصية السعودي (سدايا) وإفصاحات خدمات Google وYouTube API."
      : "Official QafNest Privacy Policy covering Saudi PDPL/SDAIA compliance, Google User Data use, and YouTube API Services disclosures.";

  return {
    metadataBase: new URL(resolvedBaseUrl),
    title,
    description,
    alternates,
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "QafNest",
      locale: lang === "ar" ? "ar_SA" : "en_US",
      type: "article",
    },
  };
}

export default async function PrivacyPolicyPage() {
  const cms = await getServerPublicCmsWorkspace();

  return (
    <div className="min-h-screen bg-[#FAFAFC] dark:bg-[#07060A] text-slate-900 dark:text-slate-100 flex flex-col justify-between selection:bg-[#4F2396]/20 scroll-smooth">
      <Navbar />
      <StandalonePolicyChapterView slug="privacy-policy" initialCms={cms} />
      <Footer />
    </div>
  );
}
