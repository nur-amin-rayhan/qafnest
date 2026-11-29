import { createBrowserClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getMediaSupabaseConfig, getSupabaseConfig } from "@/lib/supabase/config";

export function createClient() {
  const { url, key } = getSupabaseConfig();
  return createBrowserClient(url, key, {
    cookieOptions: {
      name: "sb-qafnest-host-auth",
    },
  });
}

/**
 * Creates a stateless browser client pointing to the dedicated media Supabase project
 * (or the primary Supabase project if no separate media project is configured).
 */
export function createMediaClient() {
  const { url, key } = getMediaSupabaseConfig();
  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
