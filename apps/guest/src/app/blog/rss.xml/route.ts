import { NextResponse } from "next/server";
import { getAllBlogs, loadHydratedBlogs } from "@qafnest/shared/blogStore";

export const dynamic = "force-dynamic";

const SITE_ORIGIN = "https://qafnest.com";

function escapeXml(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const hydrated = await loadHydratedBlogs().catch(() => []);
  const blogs = (hydrated.length > 0 ? hydrated : getAllBlogs()).filter(
    (b) => b && b.slug && b.status !== "draft"
  );

  const itemsXml = blogs
    .map((b) => {
      const link = `${SITE_ORIGIN}/en/blog/${encodeURIComponent(b.slug)}`;
      const title = b.titleEn || b.titleAr || b.slug;
      const desc = b.excerptEn || b.excerptAr || title;
      const pubDate = new Date(b.createdAt || b.date || Date.now()).toUTCString();
      const imageUrl = (b.coverImage || "").trim();
      const enclosure = imageUrl
        ? `\n      <enclosure url="${escapeXml(imageUrl)}" type="image/jpeg" />`
        : "";
      return `    <item>
      <title>${escapeXml(title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(desc)}</description>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <category>${escapeXml(b.categoryNameEn || b.category || "Guides")}</category>${enclosure}
    </item>`;
    })
    .join("\n");

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>QafNest Journal — Saudi Chalets, Villas, Farms &amp; Serviced Apartments</title>
    <link>${SITE_ORIGIN}/en/blog</link>
    <atom:link href="${SITE_ORIGIN}/blog/rss.xml" rel="self" type="application/rss+xml" />
    <description>In-depth neighborhood guides to booking verified chalets, private pool villas, country farms, and serviced apartments across Saudi Arabia.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(rssXml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
    },
  });
}
