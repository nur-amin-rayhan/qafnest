import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { hydrateSharedJsonFile } from "@qafnest/shared/serverJsonStore";
import type { SharedBlogPost } from "@qafnest/shared";
import { getServerPublicCmsWorkspace } from "@/lib/cms/serverCmsWorkspace";
import { getSeoAlternates } from "@/lib/localization/localeHelper";
import { BLOG_POST_DETAILS } from "./../data/blogDetailPosts";

export const dynamic = "force-dynamic";

const baseUrl =
  process.env.NEXT_PUBLIC_GUEST_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV === "production" ? "https://qafnest.com" : "http://localhost:3000");

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const [{ slug: rawSlug }, cookieStore, reqHeaders, cms, cmsBlogs] = await Promise.all([
    params,
    cookies(),
    headers(),
    getServerPublicCmsWorkspace(),
    hydrateSharedJsonFile<SharedBlogPost[]>("cms-blogs.json", () => []).catch(() => [] as SharedBlogPost[]),
  ]);

  const headerLang = reqHeaders.get("x-qafnest-locale");
  const rawLang = headerLang || cookieStore.get("qafnest_lang")?.value;
  const lang: "ar" | "en" = rawLang === "en" ? "en" : "ar";

  const slug = decodeURIComponent(rawSlug || "").trim();
  const cmsPost = Array.isArray(cmsBlogs)
    ? cmsBlogs.find((b) => b && b.slug === slug && b.status !== "draft")
    : undefined;
  const staticPost = BLOG_POST_DETAILS[slug];

  const seo = cms.globals.siteSeo;
  const resolvedBaseUrl = seo?.openGraph?.url?.trim() || baseUrl;
  const { canonical: defaultCanonical, alternates } = getSeoAlternates(
    `/blog/${encodeURIComponent(slug)}`,
    lang,
    resolvedBaseUrl
  );

  const customCanonical =
    lang === "ar"
      ? cmsPost?.seo?.canonicalUrlAr?.trim() || cmsPost?.seo?.canonicalUrl?.trim()
      : cmsPost?.seo?.canonicalUrl?.trim();
  const canonical = customCanonical || defaultCanonical;

  const title =
    lang === "ar"
      ? cmsPost?.seo?.metaTitleAr?.trim() ||
        cmsPost?.titleAr?.trim() ||
        staticPost?.titleAr ||
        "مدونة قاف نست"
      : cmsPost?.seo?.metaTitleEn?.trim() ||
        cmsPost?.titleEn?.trim() ||
        staticPost?.titleEn ||
        "QafNest Journal";

  const description =
    lang === "ar"
      ? cmsPost?.seo?.metaDescriptionAr?.trim() ||
        cmsPost?.excerptAr?.trim() ||
        staticPost?.excerptAr ||
        "اكتشف أدلة الإقامة والسياحة في المملكة العربية السعودية عبر مدونة قاف نست."
      : cmsPost?.seo?.metaDescriptionEn?.trim() ||
        cmsPost?.excerptEn?.trim() ||
        staticPost?.excerptEn ||
        "Explore curated Saudi travel guides and luxury stay tips on QafNest Journal.";

  const keywords =
    Array.isArray(cmsPost?.seo?.keywords) && cmsPost.seo.keywords.length > 0
      ? cmsPost.seo.keywords.join(", ")
      : lang === "ar"
        ? "مدونة قاف نست, شاليهات السعودية, دليل السفر السعودية"
        : "QafNest blog, Saudi Arabia chalets, Saudi travel guide";

  const ogImage =
    cmsPost?.seo?.ogImage?.trim() ||
    cmsPost?.coverImage?.trim() ||
    staticPost?.image ||
    seo?.openGraph?.image?.trim() ||
    undefined;

  const publishedTime = cmsPost?.createdAt || cmsPost?.date || staticPost?.date;
  const modifiedTime = cmsPost?.updatedAt || publishedTime;

  return {
    metadataBase: new URL(resolvedBaseUrl),
    title,
    description,
    keywords,
    alternates: {
      ...alternates,
      canonical,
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
      type: "article",
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default function BlogSlugLayout({ children }: LayoutProps) {
  return children;
}
