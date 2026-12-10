import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAdminOrServerClient } from "@/lib/supabase/service";
import { signPortalSessionToken } from "@qafnest/shared/portalSessionEdge";
import {
  getRegisteredPortalRole,
  registerPortalAccount,
} from "@qafnest/shared/portalRegistryStore";
import { normalizePhoneInput, normalizeSaudiPhone } from "@qafnest/shared/phone";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const requestedNext = requestUrl.searchParams.get("next") || "/";
  const isSafeRelativePath = requestedNext.startsWith("/") && !/^\/[\/\\]/.test(requestedNext);
  let destination = new URL(isSafeRelativePath ? requestedNext : "/", requestUrl.origin);
  if (destination.origin !== requestUrl.origin) {
    destination = new URL("/", requestUrl.origin);
  }

  if (!code) {
    destination.searchParams.set("auth_error", "confirmation_code_missing");
    return NextResponse.redirect(destination);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    destination.searchParams.set("auth_error", "confirmation_failed");
    return NextResponse.redirect(destination);
  }

  const user = data.user;
  const devHostId =
    process.env.NEXT_PUBLIC_DEV_HOST_ID || "00000000-0000-0000-0000-000000000002";
  const registeredRole = await getRegisteredPortalRole(user.id);
  const isHost =
    registeredRole === "host" ||
    user.app_metadata?.role === "host" ||
    user.user_metadata?.role === "host" ||
    user.id === devHostId;

  if (isHost) {
    await supabase.auth.signOut().catch(() => {});
    destination.searchParams.set("auth_error", "host_account_not_allowed");
    return NextResponse.redirect(destination);
  }

  if (!registeredRole) {
    await registerPortalAccount(user.id, "guest", "supabase").catch(() => null);
  }

  const rawPhone =
    user.phone ||
    (typeof user.user_metadata?.phone === "string" ? user.user_metadata.phone : null);
  const phone = rawPhone
    ? normalizeSaudiPhone(rawPhone) || normalizePhoneInput(rawPhone)
    : null;
  const googleName =
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim()) ||
    null;
  const googleAvatar =
    (typeof user.user_metadata?.avatar_url === "string" && user.user_metadata.avatar_url.trim()) ||
    (typeof user.user_metadata?.picture === "string" && user.user_metadata.picture.trim()) ||
    null;

  try {
    const db = await getAdminOrServerClient();
    await db.from("profiles").upsert(
      {
        id: user.id,
        ...(googleName ? { full_name: googleName } : {}),
        ...(googleAvatar ? { avatar_url: googleAvatar } : {}),
        ...(phone ? { phone } : {}),
        role: "guest",
      },
      { onConflict: "id" }
    );
  } catch {}

  const signedToken = await signPortalSessionToken(
    {
      sub: user.id,
      role: "guest",
      provider: "supabase",
      phone,
      email: user.email || null,
      name: googleName,
    },
    60 * 60 * 24 * 7
  );

  const response = NextResponse.redirect(destination);
  if (signedToken) {
    response.cookies.set("qafnest_has_guest_session", signedToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }
  return response;
}
