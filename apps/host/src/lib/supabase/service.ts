import { createClient as createSupabaseClient, SupabaseClient } from "@supabase/supabase-js";
import { getMediaSupabaseConfig, getSupabaseConfig } from "@/lib/supabase/config";

/**
 * Returns a Supabase client configured with the service role key.
 * This client bypasses RLS policies and must only be used inside secure server-side routes
 * after the host identity has been authenticated and verified.
 */
export function getHostServiceRoleClient(): SupabaseClient | null {
  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ""
  ).trim();

  if (!serviceRoleKey) {
    console.warn("Notice: SUPABASE_SERVICE_ROLE_KEY not configured on host server.");
    return null;
  }

  const { url } = getSupabaseConfig();
  return createSupabaseClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/**
 * Returns a Supabase client dedicated to media storage operations.
 * Uses NEXT_PUBLIC_MEDIA_SUPABASE_URL + SUPABASE_MEDIA_SERVICE_ROLE_KEY (or SUPABASE_MEDIA_SECRET_KEY)
 * when configured, falling back to the primary service role client otherwise.
 */
export function getHostMediaServiceRoleClient(): SupabaseClient | null {
  const mediaUrl = (
    process.env.MEDIA_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_MEDIA_SUPABASE_URL
  )?.trim();
  if (!mediaUrl) {
    return getHostServiceRoleClient();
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

  return createSupabaseClient(mediaUrl, effectiveKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

