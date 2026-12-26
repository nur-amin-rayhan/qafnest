import React from "react";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { loadHydratedBlogs } from "@qafnest/shared/blogStore";
import { safeJsonLdStringify } from "@qafnest/shared/escapeHtml";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import { getServerPublicCmsWorkspace } from "@/lib/cms/serverCmsWorkspace";
import { getSeoAlternates } from "@/lib/localization/localeHelper";
import { BLOG_POST_DETAILS } from "../data/blogDetailPosts";
import BlogDetailClient from "../components/BlogDetailClient";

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

function countPlainWords(html?: string): number {
  if (!html) return 0;
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

interface BlogSlugPageProps {
  params: Promise<{ slug: string }> | { slug: string };
}

export default async function BlogPostDetailPage({ params }: BlogSlugPageProps) {
  const [{ slug: rawSlug }, cookieStore, reqHeaders, cms, rawBlogs] = await Promise.all([
    Promise.resolve(params),
    cookies(),
    headers(),
    getServerPublicCmsWorkspace(),
    loadHydratedBlogs().catch(() => []),
  ]);

  const headerLang = reqHeaders.get("x-qafnest-locale");
  const nonce = reqHeaders.get("x-nonce") || undefined;
  const rawLang = headerLang || cookieStore.get("qafnest_lang")?.value;
  const lang: "ar" | "en" = rawLang === "en" ? "en" : "ar";

  const slug = decodeURIComponent(rawSlug || "").trim();
  const publishedBlogs = (Array.isArray(rawBlogs) ? rawBlogs : []).filter(
    (b) => b && b.slug && b.status === "published"
  );

  const normalizedSlug = slug.toLowerCase();
  const cmsPost = publishedBlogs.find(
    (b) =>
      b.slug.toLowerCase() === normalizedSlug ||
      (normalizedSlug === "jeddah-beachfront-villas-guide" &&
        b.slug.toLowerCase() === "obhur-private-beach-villas-jeddah-coastal-living")
  );
  const staticPost = !cmsPost ? BLOG_POST_DETAILS[slug] : undefined;

  if (!cmsPost && !staticPost) {
    notFound();
  }

  const post = cmsPost
    ? {
        ...staticPost,
        ...cmsPost,
        // Never inherit static sample stock photos when a CMS post has no coverImage
        coverImage: (cmsPost.coverImage || "").trim(),
        image: (cmsPost.coverImage || "").trim(),
      }
    : {
        ...staticPost!,
        coverImage: (staticPost!.coverImage || "").trim(),
        image: (staticPost!.coverImage || "").trim(),
      };

  const seo = cms.globals.siteSeo;
  const resolvedBaseUrl = resolveCanonicalOrigin(seo?.openGraph?.url);
  const canonicalSlug = post.slug || slug;
  const { canonical } = getSeoAlternates(
    `/blog/${encodeURIComponent(canonicalSlug)}`,
    lang,
    resolvedBaseUrl
  );

  const title = lang === "ar" ? post.titleAr || post.titleEn : post.titleEn || post.titleAr;
  const description =
    lang === "ar"
      ? cmsPost?.seo?.metaDescriptionAr?.trim() || post.excerptAr || post.excerptEn
      : cmsPost?.seo?.metaDescriptionEn?.trim() || post.excerptEn || post.excerptAr;
  const activeHtml =
    lang === "ar"
      ? post.contentHtmlAr || post.contentHtmlEn || ""
      : post.contentHtmlEn || post.contentHtmlAr || "";
  const wordCount = countPlainWords(activeHtml);
  const coverImage = String(post.coverImage || "").trim();
  const publishedDate = cmsPost?.createdAt || post.date || "2026-12-21";
  const modifiedDate = cmsPost?.updatedAt || publishedDate;

  const jsonLd: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": canonical,
      },
      url: canonical,
      inLanguage: lang === "ar" ? "ar-SA" : "en-US",
      headline: title,
      description,
      ...(coverImage ? { image: coverImage } : {}),
      ...(wordCount > 0 ? { wordCount } : {}),
      datePublished: publishedDate,
      dateModified: modifiedDate,
      author: {
        "@type": "Person",
        name: post.author || "QafNest Editorial",
        jobTitle:
          lang === "ar"
            ? post.authorRoleAr || "محلل قطاع الضيافة"
            : post.authorRoleEn || "Hospitality Analyst",
      },
      publisher: {
        "@type": "Organization",
        name: "QafNest",
        url: resolvedBaseUrl,
        logo: {
          "@type": "ImageObject",
          url: `${resolvedBaseUrl}/logos/qafnest-google-publisher-logo-light-600x150.png`,
        },
      },
    },
    {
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
          name: lang === "ar" ? "المدونة" : "Blog",
          item: `${resolvedBaseUrl}/${lang}/blog`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: title,
          item: canonical,
        },
      ],
    },
  ];

  const faqItems = Array.isArray(cmsPost?.faqs)
    ? cmsPost.faqs.filter((f) => f && (lang === "ar" ? f.questionAr && f.answerAr : f.questionEn && f.answerEn))
    : [];
  if (faqItems.length > 0) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: lang === "ar" ? "ar-SA" : "en-US",
      mainEntity: faqItems.map((f) => ({
        "@type": "Question",
        name: lang === "ar" ? f.questionAr : f.questionEn,
        acceptedAnswer: {
          "@type": "Answer",
          text: lang === "ar" ? f.answerAr : f.answerEn,
        },
      })),
    });
  }

  const blogSummaries = publishedBlogs.map((b) => ({
    id: b.id,
    slug: b.slug,
    titleEn: b.titleEn,
    titleAr: b.titleAr,
    excerptEn: b.excerptEn,
    excerptAr: b.excerptAr,
    category: b.category,
    categoryNameEn: b.categoryNameEn,
    categoryNameAr: b.categoryNameAr,
    coverImage: b.coverImage,
    date: b.date,
    createdAt: b.createdAt,
    readTimeEn: b.readTimeEn,
    readTimeAr: b.readTimeAr,
    tags: b.tags,
  }));

  return (
    <div className="min-h-screen bg-[#FAFAFC] dark:bg-[#07060A] text-slate-900 dark:text-slate-100 flex flex-col justify-between selection:bg-[#4F2396]/20 scroll-smooth">
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLd) }}
      />
      <Navbar />
      <BlogDetailClient
        slug={canonicalSlug}
        initialPost={post}
        initialAllBlogs={blogSummaries}
        initialLanguage={lang}
      />
      <Footer />
    </div>
  );
}
