import { NextRequest, NextResponse } from "next/server";
import { hydrateSharedJsonFile, persistSharedJsonFile } from "@qafnest/shared/serverJsonStore";
import { GOOGLE_LEGAL_POLICY_VERSION_MARKER } from "@qafnest/shared/googleYoutubeLegalContent";
import { isAdminRequest } from "@/lib/adminApi";
import { createDefaultCmsWorkspace } from "@/data/cmsWorkspaceDefaults";
import {
  pullSupabaseAdminUsersIntoCms,
  pushCmsUsersToSupabase,
} from "@/lib/supabase/userSync";
import type { CmsWorkspaceData } from "@/types/cms";

export const dynamic = "force-dynamic";

const WORKSPACE_FILE = "cms-workspace-v2.json";

const LEGACY_LEGAL_PLACEHOLDERS = [
  "QafNest complies with Saudi Personal Data Protection Law (PDPL) to safeguard guest and host information.",
  "These terms govern bookings, host listings, payments, and dispute resolution on QafNest.",
  "Transparent refund tiers based on check-in notice windows with automatic wallet or card return.",
  "All short-term rentals must hold an active Ministry of Tourism permit and comply with local safety codes.",
];

function upgradeLegacyLegalPages(
  stored: CmsWorkspaceData["legalPages"],
  defaults: CmsWorkspaceData["legalPages"]
): CmsWorkspaceData["legalPages"] {
  const defaultBySlug = new Map(defaults.map((p) => [p.slug, p]));
  const upgraded = stored.map((page) => {
    const def = defaultBySlug.get(page.slug);
    if (!def) return page;
    const enHtml = String(page.content?.en || "");
    const isLegacyStub =
      enHtml.length < 260 &&
      LEGACY_LEGAL_PLACEHOLDERS.some((stub) => enHtml.includes(stub));
    const needsGoogleYoutubeUpgrade =
      ((page.slug === "privacy-policy" || page.slug === "privacy") &&
        !enHtml.includes(GOOGLE_LEGAL_POLICY_VERSION_MARKER)) ||
      ((page.slug === "terms-and-conditions" || page.slug === "terms") &&
        !enHtml.includes(GOOGLE_LEGAL_POLICY_VERSION_MARKER)) ||
      (page.slug === "host-terms-of-use" &&
        (!enHtml.includes(GOOGLE_LEGAL_POLICY_VERSION_MARKER) || !enHtml.includes("policy-welcome-box")));

    if (isLegacyStub || needsGoogleYoutubeUpgrade) {
      return {
        ...page,
        title: def.title,
        content: def.content,
        metaDescription: def.metaDescription,
      };
    }
    const nextPortal = page.portal || def.portal;
    const isHostPage =
      nextPortal === "host" ||
      page.slug === "host-terms-of-use" ||
      page.slug === "host-compliance-policy";
    const needsHostCanonicalFix =
      isHostPage &&
      (typeof page.canonicalUrl === "string" || !page.canonicalUrl);

    return {
      ...page,
      portal: (isHostPage ? "host" : nextPortal) as CmsWorkspaceData["legalPages"][number]["portal"],
      ...(needsHostCanonicalFix ? { canonicalUrl: def.canonicalUrl } : {}),
    };
  });

  // Ensure Cookies Policy and Host Terms of Use exist if missing from an older saved workspace
  const existingSlugs = new Set(upgraded.map((p) => p.slug));
  const cookiesDef = defaultBySlug.get("cookies-policy");
  if (cookiesDef && !existingSlugs.has("cookies-policy") && !existingSlugs.has("cookies")) {
    upgraded.push(cookiesDef);
  }
  const hostTermsDef = defaultBySlug.get("host-terms-of-use");
  if (hostTermsDef && !existingSlugs.has("host-terms-of-use")) {
    upgraded.push(hostTermsDef);
  }
  return upgraded;
}

function upgradeLegacyFaqs(
  stored: CmsWorkspaceData["faqs"] | undefined,
  defaults: CmsWorkspaceData["faqs"]
): CmsWorkspaceData["faqs"] {
  if (!Array.isArray(stored) || stored.length < 10) {
    return defaults;
  }
  const normalized = stored.map((f, i) => {
    const def = defaults.find((d) => d.id === f.id) || defaults[i];
    return {
      ...f,
      category: f.category || def?.category || "booking",
      portal: f.portal || def?.portal || "both",
    };
  });
  const hasHostFaq = normalized.some((f) => f.portal === "host");
  if (!hasHostFaq) {
    const existingIds = new Set(normalized.map((f) => f.id));
    const hostDefaults = defaults.filter((d) => d.portal === "host" && !existingIds.has(d.id));
    return [...normalized, ...hostDefaults];
  }
  return normalized;
}

function deduplicateUsers(users: CmsWorkspaceData["users"]): CmsWorkspaceData["users"] {
  const seenEmails = new Set<string>();
  const clean: CmsWorkspaceData["users"] = [];
  for (const u of users) {
    if (!u || !u.email) continue;
    const normEmail = u.email.trim().toLowerCase();
    if (seenEmails.has(normEmail)) continue;
    seenEmails.add(normEmail);
    const { password: _omittedPassword, ...safeUser } = u as CmsWorkspaceData["users"][number] & { password?: string };
    void _omittedPassword;
    clean.push({
      ...safeUser,
      email: normEmail,
      status: safeUser.status || "active",
      createdAt: safeUser.createdAt || safeUser.updatedAt || new Date().toISOString(),
    });
  }
  return clean;
}

function mergeWithDefaults(partial: Partial<CmsWorkspaceData> | null | undefined): CmsWorkspaceData {
  const defaults = createDefaultCmsWorkspace();
  if (!partial || typeof partial !== "object") return defaults;

  const legalPages = Array.isArray(partial.legalPages)
    ? upgradeLegacyLegalPages(partial.legalPages, defaults.legalPages)
    : defaults.legalPages;

  const destinations =
    Array.isArray(partial.destinations) && partial.destinations.length > 0
      ? partial.destinations
      : defaults.destinations;

  const media = Array.isArray(partial.media) ? partial.media : [];
  const rawUsers = Array.isArray(partial.users) ? partial.users : defaults.users;

  return {
    users: deduplicateUsers(rawUsers),
    media,
    categories: Array.isArray(partial.categories) ? partial.categories : defaults.categories,
    roles: Array.isArray(partial.roles) ? partial.roles : defaults.roles,
    faqs: upgradeLegacyFaqs(partial.faqs, defaults.faqs),
    homePopups: Array.isArray(partial.homePopups) ? partial.homePopups : defaults.homePopups,
    destinations,
    businessPages: Array.isArray(partial.businessPages) ? partial.businessPages : defaults.businessPages,
    legalPages,
    navigationLinks: Array.isArray(partial.navigationLinks) ? partial.navigationLinks : defaults.navigationLinks,
    socialLinks: Array.isArray(partial.socialLinks) ? partial.socialLinks : defaults.socialLinks,
    globals: {
      homeHero: partial.globals?.homeHero ?? defaults.globals.homeHero,
      features: partial.globals?.features ?? defaults.globals.features,
      fleetCapabilities: partial.globals?.fleetCapabilities ?? defaults.globals.fleetCapabilities,
      coverageNetwork: partial.globals?.coverageNetwork ?? defaults.globals.coverageNetwork,
      industries: partial.globals?.industries ?? defaults.globals.industries,
      contactUs:
        partial.globals?.contactUs?.address?.en?.includes("Riyadh (HQ)")
          ? {
              ...partial.globals.contactUs,
              address: defaults.globals.contactUs.address,
            }
          : partial.globals?.contactUs ?? defaults.globals.contactUs,
      siteSeo: {
        ...defaults.globals.siteSeo,
        ...(partial.globals?.siteSeo || {}),
        robots: {
          ...defaults.globals.siteSeo.robots,
          ...(partial.globals?.siteSeo?.robots || {}),
        },
      },
      gtm: partial.globals?.gtm ?? defaults.globals.gtm,
      aboutUs:
        partial.globals?.aboutUs?.content?.en &&
        !partial.globals.aboutUs.content.en.includes("Qafnest Establishment") &&
        partial.globals.aboutUs.content.en.includes("Headquartered in Riyadh")
          ? {
              ...partial.globals.aboutUs,
              content: defaults.globals.aboutUs.content,
            }
          : partial.globals?.aboutUs ?? defaults.globals.aboutUs,
    },
  };
}

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const raw = await hydrateSharedJsonFile<Partial<CmsWorkspaceData>>(
      WORKSPACE_FILE,
      () => createDefaultCmsWorkspace()
    );
    const workspace = mergeWithDefaults(raw);
    workspace.users = deduplicateUsers(await pullSupabaseAdminUsersIntoCms(workspace.users));
    return NextResponse.json(
      { success: true, workspace },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: unknown) {
    console.error("[cms workspace GET] error:", err);
    return NextResponse.json({ error: "Failed to load CMS workspace" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { workspace?: Partial<CmsWorkspaceData> };
    const existing = await hydrateSharedJsonFile<Partial<CmsWorkspaceData>>(
      WORKSPACE_FILE,
      () => createDefaultCmsWorkspace()
    );
    const incomingPayload = body.workspace || (body as Partial<CmsWorkspaceData>);
    if (Array.isArray(incomingPayload?.users)) {
      await pushCmsUsersToSupabase(incomingPayload.users);
    }
    const merged = mergeWithDefaults({
      ...existing,
      ...incomingPayload,
      globals: {
        ...(existing?.globals || {}),
        ...(incomingPayload?.globals || {}),
      } as CmsWorkspaceData["globals"],
    });
    await persistSharedJsonFile(WORKSPACE_FILE, merged);
    return NextResponse.json(
      { success: true, workspace: merged },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: unknown) {
    console.error("[cms workspace PUT] error:", err);
    return NextResponse.json({ error: "Failed to save CMS workspace" }, { status: 500 });
  }
}
