import type { Metadata, Viewport } from "next";
import { safeJsonLdStringify } from "@qafnest/shared/escapeHtml";
import localFont from "next/font/local";
import { cookies, headers } from "next/headers";
import { DynamicHostSeoTags } from "@/components/common/DynamicHostSeoTags";
import {
  DEFAULT_HOST_LOCALE,
  HOST_LANG_COOKIE,
  HOST_LOCALE_HEADER,
  HOST_PATHNAME_HEADER,
  getHostBaseUrl,
  getHostSeoAlternates,
  isPrivateHostPath,
  normalizeHostLocale,
} from "@/lib/hostLocale";
import "./globals.css";
import { HostAuthProvider } from "@/context/HostAuthContext";
import HostAuthModal from "@/components/modals/HostAuthModal";
import HostCookieConsentBanner from "@/components/common/HostCookieConsentBanner";

const geist = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist",
  weight: "100 900",
  display: "swap",
});

const dinNext = localFont({
  src: [
    { path: "./fonts/DINNextLTArabic-Light.woff", weight: "300", style: "normal" },
    { path: "./fonts/DINNextLTArabic-Regular.woff", weight: "400", style: "normal" },
    { path: "./fonts/DINNextLTArabic-Medium.woff", weight: "500", style: "normal" },
    { path: "./fonts/DINNextLTArabic-Bold.woff", weight: "700", style: "normal" },
    { path: "./fonts/DINNextLTArabic-Black.woff", weight: "900", style: "normal" },
  ],
  variable: "--font-arabic",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#06060b" },
    { media: "(prefers-color-scheme: light)", color: "#f3f3f7" },
  ],
};

const baseUrl =
  process.env.NEXT_PUBLIC_HOST_URL ||
  process.env.NEXT_PUBLIC_HOST_PORTAL_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://business.qafnest.com"
    : "http://localhost:3001");

export async function generateMetadata(): Promise<Metadata> {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const headerLocale = normalizeHostLocale(headerStore.get(HOST_LOCALE_HEADER));
  const cookieLocale = normalizeHostLocale(cookieStore.get(HOST_LANG_COOKIE)?.value);
  const lang = headerLocale ?? cookieLocale ?? DEFAULT_HOST_LOCALE;
  const pathname = headerStore.get(HOST_PATHNAME_HEADER) || "/";
  const resolvedBaseUrl = getHostBaseUrl() || baseUrl;

  const title =
    lang === "en" ? "QafNest Business · Host with confidence" : "أعمال قاف نست · استضف بثقة";
  const description =
    lang === "en"
      ? "A dedicated host platform to prepare property listings and manage availability, reservations and hosting activity on QafNest."
      : "منصة المضيفين لتجهيز قوائم العقارات وإدارة التوافر والحجوزات والأرباح على قاف نست.";

  const INDEXABLE_HOST_PATHS = new Set(["/", "/faq", "/contact", "/terms"]);
  const isPrivate = isPrivateHostPath(pathname) || !INDEXABLE_HOST_PATHS.has(pathname);
  const alternates = isPrivate ? undefined : getHostSeoAlternates(pathname, lang, resolvedBaseUrl);

  return {
    metadataBase: new URL(resolvedBaseUrl),
    title,
    description,
    authors: [{ name: "Qafnest Establishment" }],
    publisher: "Qafnest Establishment",
    alternates,
    robots: isPrivate
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: { index: false, follow: false },
        }
      : { index: true, follow: true },
    openGraph: alternates
      ? {
          title,
          description,
          url: alternates.canonical,
          locale: lang === "en" ? "en_US" : "ar_SA",
          alternateLocale: lang === "en" ? ["ar_SA"] : ["en_US"],
          siteName: "QafNest Business",
          type: "website",
        }
      : undefined,
  };
}

export default async function HostRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const headerLocale = normalizeHostLocale(headerStore.get(HOST_LOCALE_HEADER));
  const cookieLocale = normalizeHostLocale(cookieStore.get(HOST_LANG_COOKIE)?.value);
  const initialLang: "ar" | "en" = headerLocale ?? cookieLocale ?? DEFAULT_HOST_LOCALE;
  const initialDir = initialLang === "ar" ? "rtl" : "ltr";

  const themeCookie = cookieStore.get("qafnest_host_theme")?.value;
  const initialTheme = themeCookie === "light" ? "light" : "dark";

  const prePaintLocaleScript = `(function(){try{var p=window.location.pathname||"";var m=p.match(/^\\/(ar|en)(?:\\/|$)/);if(m){var l=m[1];document.documentElement.lang=l;document.documentElement.dir=l==="ar"?"rtl":"ltr";}var mTheme=document.cookie.match(/(?:^|;\\s*)qafnest_host_theme=([^;]+)/);var th=(mTheme?mTheme[1]:null)||localStorage.getItem("qafnest_host_theme")||"${initialTheme}";if(th==="dark"){document.documentElement.classList.add("dark");document.documentElement.classList.remove("light");}else{document.documentElement.classList.add("light");document.documentElement.classList.remove("dark");}}catch(e){}})();`;

  const hostOrgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "QafNest Business",
    legalName: "Qafnest Establishment",
    alternateName: [
      "Qafnest Establishment",
      "Qafnest Hotel & Tourism Services Establishment",
      "مؤسسة قاف نست",
      "مؤسسة قاف نست للخدمات الفندقية والسياحية",
    ],
    url: getHostBaseUrl() || baseUrl,
    taxID: "311864954200003",
    vatID: "311864954200003",
    identifier: "7037051153",
    telephone: "+966576707709",
    email: "support@qafnest.com",
    address: {
      "@type": "PostalAddress",
      streetAddress: "4056, Jeddah",
      addressLocality: "Jeddah",
      addressRegion: "Makkah Province",
      postalCode: "22262-7446",
      addressCountry: "SA",
    },
  };

  return (
    <html
      lang={initialLang}
      dir={initialDir}
      className={`${geist.variable} ${dinNext.variable} ${initialTheme}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: prePaintLocaleScript }} />
        <script
          type="application/ld+json"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(hostOrgJsonLd) }}
        />
      </head>
      <body
        className="font-body relative min-h-screen bg-[#f3f3f7] dark:bg-[#06060b] text-slate-900 dark:text-slate-100 selection:bg-violet-200"
        suppressHydrationWarning
      >
        <HostAuthProvider initialLang={initialLang}>
          <DynamicHostSeoTags lang={initialLang} />
          {children}
          <HostAuthModal />
          <HostCookieConsentBanner lang={initialLang} />
        </HostAuthProvider>
      </body>
    </html>
  );
}
