import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { HostFaqView } from "@/components/cms/HostFaqView";
import { getServerHostCmsWorkspace } from "@/lib/cms/serverHostCms";
import {
  DEFAULT_HOST_LOCALE,
  HOST_LANG_COOKIE,
  HOST_LOCALE_HEADER,
  getHostBaseUrl,
  getHostSeoAlternates,
  normalizeHostLocale,
} from "@/lib/hostLocale";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const lang =
    normalizeHostLocale(headerStore.get(HOST_LOCALE_HEADER)) ??
    normalizeHostLocale(cookieStore.get(HOST_LANG_COOKIE)?.value) ??
    DEFAULT_HOST_LOCALE;
  const baseUrl = getHostBaseUrl();
  const alternates = getHostSeoAlternates("/faq", lang, baseUrl);

  const title =
    lang === "ar"
      ? "الأسئلة الشائعة للمضيفين | أعمال قاف نست"
      : "Host Frequently Asked Questions | QafNest Business";
  const description =
    lang === "ar"
      ? "إجابات واضحة لمضيفي قاف نست حول إدراج العقارات، التصاريح، التحويلات المالية، وحماية المضيف."
      : "Clear answers for QafNest Hosts on property onboarding, permits, SAMA payouts, and host protection.";

  return {
    metadataBase: new URL(baseUrl),
    title,
    description,
    alternates,
    robots: { index: true, follow: true },
  };
}

export default async function HostFaqPage() {
  const cms = await getServerHostCmsWorkspace();
  return <HostFaqView initialCms={cms} />;
}
