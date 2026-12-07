import type { MetadataRoute } from "next";
import { getHostBaseUrl } from "@/lib/hostLocale";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getHostBaseUrl();

  const allowList = [
    "/ar",
    "/en",
    "/ar/faq",
    "/en/faq",
    "/ar/contact",
    "/en/contact",
    "/ar/terms",
    "/en/terms",
  ];
  const disallowList = [
    "/api/",
    "/auth/",
    "/app/",
    "/ar/app/",
    "/en/app/",
    "/properties/",
    "/ar/properties/",
    "/en/properties/",
  ];
  const aiSearchBots = [
    "OAI-SearchBot",
    "GPTBot",
    "ChatGPT-User",
    "PerplexityBot",
    "ClaudeBot",
    "Google-Extended",
    "Applebot-Extended",
  ];

  return {
    rules: [
      {
        userAgent: "*",
        allow: allowList,
        disallow: disallowList,
      },
      ...aiSearchBots.map((bot) => ({
        userAgent: bot,
        allow: allowList,
        disallow: disallowList,
      })),
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
