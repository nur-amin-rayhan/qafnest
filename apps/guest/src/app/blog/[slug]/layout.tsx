import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { loadHydratedBlogs } from "@qafnest/shared/blogStore";
import { getServerPublicCmsWorkspace } from "@/lib/cms/serverCmsWorkspace";
import { getSeoAlternates } from "@/lib/localization/localeHelper";
import { BLOG_POST_DETAILS } from "../data/blogDetailPosts";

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

/**
 * Guarantees strict locale canonical alignment:
 * - /ar/blog/<slug> ALWAYS receives an /ar/blog/<slug> canonical
 * - /en/blog/<slug> ALWAYS receives an /en/blog/<slug> canonical
 * - localhost origins saved during local CMS edits are normalized to the active site origin
 */
function normalizeLocaleCanonical(
  rawCustomUrl: string | undefined,
  lang: "ar" | "en",
  defaultCanonical: string,
  origin: string
): string {
  const trimmed = (rawCustomUrl || "").trim();
  if (!trimmed) return defaultCanonical;

  try {
    const parsed = new URL(trimmed);
    const isLocalOrigin = /^(localhost|127\.0\.0\.1)$/i.test(parsed.hostname);
    const targetOrigin = isLocalOrigin ? origin : `${parsed.protocol}//${parsed.host}`;
    let pathname = parsed.pathname.replace(/\/+$/, "");

    if (lang === "ar") {
      if (pathname.startsWith("/en/")) {
        pathname = `/ar/${pathname.slice(4)}`;
      } else if (!pathname.startsWith("/ar/")) {
        pathname = `/ar${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
      }
    } else {
      if (pathname.startsWith("/ar/")) {
        pathname = `/en/${pathname.slice(4)}`;
      } else if (!pathname.startsWith("/en/")) {
        pathname = `/en${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
      }
    }

    return `${targetOrigin}${pathname}`;
  } catch {
    return defaultCanonical;
  }
}

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ slug: string }> | { slug: string };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }> | { slug: string };
}): Promise<Metadata> {
  const [{ slug: rawSlug }, cookieStore, reqHeaders, cms, cmsBlogs] = await Promise.all([
    Promise.resolve(params),
    cookies(),
    headers(),
    getServerPublicCmsWorkspace(),
    loadHydratedBlogs().catch(() => []),
  ]);

  const headerLang = reqHeaders.get("x-qafnest-locale");
  const rawLang = headerLang || cookieStore.get("qafnest_lang")?.value;
  const lang: "ar" | "en" = rawLang === "en" ? "en" : "ar";

  const slug = decodeURIComponent(rawSlug || "").trim();
  const cmsPost = Array.isArray(cmsBlogs)
    ? cmsBlogs.find((b) => b && b.slug.toLowerCase() === slug.toLowerCase() && b.status !== "draft")
    : undefined;
  const staticPost = !cmsPost ? BLOG_POST_DETAILS[slug] : undefined;
  const exists = Boolean(cmsPost || staticPost);

  const seo = cms.globals.siteSeo;
  const resolvedBaseUrl = resolveCanonicalOrigin(seo?.openGraph?.url);
  const canonicalSlug = cmsPost?.slug || staticPost?.slug || slug;
  const { alternates } = getSeoAlternates(
    `/blog/${encodeURIComponent(canonicalSlug)}`,
    lang,
    resolvedBaseUrl
  );

  const arCanonical = normalizeLocaleCanonical(
    cmsPost?.seo?.canonicalUrlAr,
    "ar",
    alternates.languages.ar,
    resolvedBaseUrl
  );
  const enCanonical = normalizeLocaleCanonical(
    cmsPost?.seo?.canonicalUrl,
    "en",
    alternates.languages.en,
    resolvedBaseUrl
  );
  const canonical = lang === "ar" ? arCanonical : enCanonical;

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
        "Explore curated Saudi travel guides and stay insights on QafNest Journal.";

  const keywords =
    Array.isArray(cmsPost?.seo?.keywords) && cmsPost.seo.keywords.length > 0
      ? cmsPost.seo.keywords.join(", ")
      : lang === "ar"
        ? "مدونة قاف نست, شاليهات السعودية, دليل السفر السعودية"
        : "QafNest blog, Saudi Arabia chalets, Saudi travel guide";

  // Never fall back to sample/stock photos when an article is intentionally published without an image
  const ogImage = cmsPost
    ? cmsPost.seo?.ogImage?.trim() || cmsPost.coverImage?.trim() || undefined
    : staticPost?.coverImage?.trim() || undefined;

  const publishedTime = cmsPost?.createdAt || cmsPost?.date || staticPost?.date;
  const modifiedTime = cmsPost?.updatedAt || publishedTime;

  return {
    metadataBase: new URL(resolvedBaseUrl),
    title,
    description,
    keywords,
    alternates: {
      canonical,
      languages: {
        ar: arCanonical,
        en: enCanonical,
        "x-default": arCanonical,
      },
    },
    robots: {
      index: exists && !seo?.robots?.noIndex,
      follow: exists && !seo?.robots?.noFollow,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: seo?.siteName?.[lang]?.trim() || "QafNest",
      locale: lang === "ar" ? "ar_SA" : "en_US",
      alternateLocale: lang === "ar" ? ["en_US"] : ["ar_SA"],
      type: "article",
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default function BlogSlugLayout({ children }: LayoutProps) {
  return children;
}
