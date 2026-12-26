import React from "react";
import { cookies, headers } from "next/headers";
import { loadHydratedBlogs } from "@qafnest/shared/blogStore";
import { safeJsonLdStringify } from "@qafnest/shared/escapeHtml";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import { getServerPublicCmsWorkspace } from "@/lib/cms/serverCmsWorkspace";
import { getSeoAlternates } from "@/lib/localization/localeHelper";
import { adaptCmsPostToBlogCard } from "./data/blogPosts";
import BlogIndexClient from "./components/BlogIndexClient";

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

interface BlogPageProps {
  searchParams?:
    | Promise<{ search?: string; category?: string }>
    | { search?: string; category?: string };
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const [cookieStore, reqHeaders, cms, rawBlogs, resolvedSearch] = await Promise.all([
    cookies(),
    headers(),
    getServerPublicCmsWorkspace(),
    loadHydratedBlogs().catch(() => []),
    Promise.resolve(searchParams ?? {}),
  ]);

  const headerLang = reqHeaders.get("x-qafnest-locale");
  const nonce = reqHeaders.get("x-nonce") || undefined;
  const rawLang = headerLang || cookieStore.get("qafnest_lang")?.value;
  const lang: "ar" | "en" = rawLang === "en" ? "en" : "ar";

  const publishedBlogs = (Array.isArray(rawBlogs) ? rawBlogs : []).filter(
    (b) => b && b.slug && b.status !== "draft"
  );
  const adaptedPosts = publishedBlogs.map(adaptCmsPostToBlogCard);

  const seo = cms.globals.siteSeo;
  const resolvedBaseUrl = resolveCanonicalOrigin(seo?.openGraph?.url);
  const { canonical } = getSeoAlternates("/blog", lang, resolvedBaseUrl);

  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${canonical}#blog`,
    url: canonical,
    inLanguage: lang === "ar" ? "ar-SA" : "en-US",
    name:
      lang === "ar"
        ? "مدونة قاف نست | أدلة الشاليهات والشقق المخدومة والوجهات في السعودية"
        : "QafNest Journal | Saudi Chalets, Serviced Apartments & Stay Guides",
    description:
      lang === "ar"
        ? "أدلة ميدانية مفصلة لحجز الشاليهات والاستراحات والشقق المخدومة والفلل الخاصة في مدن المملكة العربية السعودية."
        : "In-depth neighborhood guides to booking chalets, private pool villas, country farms, and serviced apartments across Saudi Arabia.",
    publisher: {
      "@type": "Organization",
      name: "QafNest",
      url: resolvedBaseUrl,
      logo: {
        "@type": "ImageObject",
        url: `${resolvedBaseUrl}/logos/qafnest-google-publisher-logo-light-600x150.png`,
      },
    },
    blogPost: publishedBlogs.map((b) => ({
      "@type": "BlogPosting",
      headline: lang === "ar" ? b.titleAr || b.titleEn : b.titleEn || b.titleAr,
      description: lang === "ar" ? b.excerptAr || b.excerptEn : b.excerptEn || b.excerptAr,
      url: `${resolvedBaseUrl}/${lang}/blog/${encodeURIComponent(b.slug)}`,
      datePublished: b.createdAt || b.date,
      dateModified: b.updatedAt || b.createdAt || b.date,
      author: {
        "@type": "Person",
        name: b.author || "QafNest Editorial",
      },
      ...(b.coverImage?.trim() ? { image: b.coverImage.trim() } : {}),
    })),
  };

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
        name: lang === "ar" ? "مدونة قاف نست" : "QafNest Journal",
        item: canonical,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#FAFAFC] dark:bg-[#07060A] text-slate-900 dark:text-slate-100 flex flex-col justify-between selection:bg-[#4F2396]/20 scroll-smooth">
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(blogJsonLd) }}
      />
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(breadcrumbJsonLd) }}
      />
      <Navbar />
      <BlogIndexClient
        initialPosts={adaptedPosts}
        initialLanguage={lang}
        initialSearch={typeof resolvedSearch.search === "string" ? resolvedSearch.search : ""}
        initialCategory={typeof resolvedSearch.category === "string" ? resolvedSearch.category : "all"}
      />
      <Footer />
    </div>
  );
}
