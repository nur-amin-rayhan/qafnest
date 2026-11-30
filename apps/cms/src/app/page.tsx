import { redirect } from "next/navigation";
import { CmsWorkspaceShell } from "@/components/cms/CmsWorkspaceShell";
import { VALID_CMS_TABS } from "@/lib/cmsTabs";
import type { CmsTab } from "@/types/cms";

export default function ContentAndSeoCmsPage({
  searchParams,
}: {
  searchParams?: { tab?: string };
}) {
  const tab = searchParams?.tab as CmsTab | undefined;
  if (tab && (VALID_CMS_TABS as readonly string[]).includes(tab)) {
    redirect(tab === "dashboard" ? "/" : `/${tab}`);
  }
  return <CmsWorkspaceShell initialTab="dashboard" />;
}
