import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getHostServiceRoleClient } from "@/lib/supabase/service";
import { authorizeHostPortalAccount } from "@/lib/auth/serverAuth";
import { signPortalSessionToken } from "@qafnest/shared/portalSessionEdge";
import { normalizePhoneInput, normalizeSaudiPhone } from "@qafnest/shared/phone";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const requestedNext = requestUrl.searchParams.get("next") || "/app";
  const isSafeRelativePath = requestedNext.startsWith("/") && !/^\/[\/\\]/.test(requestedNext);
  let destination = new URL(isSafeRelativePath ? requestedNext : "/app", requestUrl.origin);
  if (destination.origin !== requestUrl.origin) {
    destination = new URL("/app", requestUrl.origin);
  }

  if (!code) {
    const oauthErr = requestUrl.searchParams.get("error_description") || requestUrl.searchParams.get("error");
    destination.searchParams.set("auth_error", oauthErr || "confirmation_code_missing");
    return NextResponse.redirect(destination);
  }

  const pendingCookies: Array<{ name: string; value: string; options: CookieOptions }> = [];
  const { url, key } = getSupabaseConfig();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          pendingCookies.push({ name, value, options });
        });
      },
    },
    cookieOptions: {
      name: "sb-qafnest-host-auth",
    },
  });

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    destination.searchParams.set("auth_error", "confirmation_failed");
    return NextResponse.redirect(destination);
  }

  const user = data.user;
  const allowed = await authorizeHostPortalAccount({
    uid: user.id,
    provider: "supabase",
    appMeta: (user.app_metadata || {}) as Record<string, unknown>,
    userMeta: (user.user_metadata || {}) as Record<string, unknown>,
    allowEnrollment: true,
  });

  if (!allowed) {
    await supabase.auth.signOut().catch(() => {});
    destination.searchParams.set("auth_error", "guest_account_not_allowed");
    return NextResponse.redirect(destination);
  }

  const rawPhone =
    user.phone ||
    (typeof user.user_metadata?.phone === "string" ? user.user_metadata.phone : null);
  const phone = rawPhone
    ? normalizeSaudiPhone(rawPhone) || normalizePhoneInput(rawPhone)
    : null;
  const firstLast = [
    typeof user.user_metadata?.first_name === "string" ? user.user_metadata.first_name.trim() : "",
    typeof user.user_metadata?.last_name === "string" ? user.user_metadata.last_name.trim() : "",
  ]
    .filter(Boolean)
    .join(" ");
  const givenFamily = [
    typeof user.user_metadata?.given_name === "string" ? user.user_metadata.given_name.trim() : "",
    typeof user.user_metadata?.family_name === "string" ? user.user_metadata.family_name.trim() : "",
  ]
    .filter(Boolean)
    .join(" ");
  const oauthName =
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim()) ||
    firstLast ||
    givenFamily ||
    null;
  const oauthAvatar =
    (typeof user.user_metadata?.avatar_url === "string" && user.user_metadata.avatar_url.trim()) ||
    (typeof user.user_metadata?.picture === "string" && user.user_metadata.picture.trim()) ||
    null;

  try {
    const db = getHostServiceRoleClient() || supabase;
    await db.from("profiles").upsert(
      {
        id: user.id,
        ...(oauthName ? { full_name: oauthName } : {}),
        ...(oauthAvatar ? { avatar_url: oauthAvatar } : {}),
        ...(phone ? { phone } : {}),
        role: "host",
      },
      { onConflict: "id" }
    );
  } catch {}

  const signedToken = await signPortalSessionToken(
    {
      sub: user.id,
      role: "host",
      provider: "supabase",
      phone,
      email: user.email || null,
      name: oauthName,
    },
    86400
  );

  const response = NextResponse.redirect(destination);
  pendingCookies.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });
  if (signedToken) {
    response.cookies.set("qafnest_has_host_session", signedToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 86400,
    });
  }
  return response;
}
