import HomeClient from "@/components/home/HomeClient";
import { getServerInitialProperties } from "@/lib/services/serverProperties";

export const dynamic = "force-dynamic";

export default async function Home() {
  const initialProperties = await getServerInitialProperties();
  return <HomeClient initialProperties={initialProperties} />;
}
