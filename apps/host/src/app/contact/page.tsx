import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { HostContactView } from "@/components/cms/HostContactView";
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
  const alternates = getHostSeoAlternates("/contact", lang, baseUrl);

  const title =
    lang === "ar"
      ? "تواصل مع دعم المضيفين | أعمال قاف نست"
      : "Contact Host Support | QafNest Business";
  const description =
    lang === "ar"
      ? "تواصل مع فريق دعم مضيفي قاف نست على مدار الساعة عبر الهاتف، الواتساب، أو نموذج التواصل."
      : "Reach QafNest Business Host Support 24/7 by phone, WhatsApp, email, or direct inquiry form.";

  return {
    metadataBase: new URL(baseUrl),
    title,
    description,
    alternates,
    robots: { index: true, follow: true },
  };
}

export default async function HostContactPage() {
  const cms = await getServerHostCmsWorkspace();
  return <HostContactView initialCms={cms} />;
}
