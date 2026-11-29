import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { getMediaSupabaseConfig, getSupabaseConfig } from "@/lib/supabase/config";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/adminAuth";

export function isAdminRequest(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const bearerToken = authHeader?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  const cookieToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const rawToken = bearerToken || cookieToken;
  const payload = rawToken ? verifyAdminToken(rawToken) : null;
  return Boolean(payload && payload.role === "admin");
}

export function createAdminDataClient() {
  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ""
  ).trim();
  if (!serviceRoleKey) return null;
  const { url } = getSupabaseConfig();
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/**
 * Returns a Supabase client dedicated to CMS media storage operations.
 * Uses NEXT_PUBLIC_MEDIA_SUPABASE_URL + SUPABASE_MEDIA_SERVICE_ROLE_KEY (or SUPABASE_MEDIA_SECRET_KEY)
 * when configured, falling back to createAdminDataClient() otherwise.
 */
export function createCmsMediaClient() {
  const mediaUrl = (
    process.env.MEDIA_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_MEDIA_SUPABASE_URL
  )?.trim();
  if (!mediaUrl) {
    return createAdminDataClient();
  }

  const mediaServiceKey = (
    process.env.SUPABASE_MEDIA_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_MEDIA_SECRET_KEY ||
    ""
  ).trim();
  const fallbackKey = (
    process.env.MEDIA_SUPABASE_PUBLISHABLE_KEY ||
    process.env.MEDIA_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_MEDIA_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_MEDIA_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  if (!mediaServiceKey) {
    console.warn(
      "Notice: SUPABASE_MEDIA_SERVICE_ROLE_KEY / SUPABASE_MEDIA_SECRET_KEY not configured; falling back to media anon key."
    );
  }

  const effectiveKey = mediaServiceKey || fallbackKey;
  if (!effectiveKey) return null;

  return createClient(mediaUrl, effectiveKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
