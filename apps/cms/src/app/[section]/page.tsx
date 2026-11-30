import { notFound } from "next/navigation";
import { CmsWorkspaceShell } from "@/components/cms/CmsWorkspaceShell";
import { VALID_CMS_TABS } from "@/lib/cmsTabs";
import type { CmsTab } from "@/types/cms";

export default function CmsSectionPage({
  params,
}: {
  params: { section: string };
}) {
  const { section } = params;
  if (!(VALID_CMS_TABS as readonly string[]).includes(section)) {
    notFound();
  }
  return <CmsWorkspaceShell initialTab={section as CmsTab} />;
}
