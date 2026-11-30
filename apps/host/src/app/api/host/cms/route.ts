import { NextResponse } from "next/server";
import { getServerHostCmsWorkspace } from "@/lib/cms/serverHostCms";

export const dynamic = "force-dynamic";

export async function GET() {
  const cms = await getServerHostCmsWorkspace();
  return NextResponse.json(
    { success: true, ...cms },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
