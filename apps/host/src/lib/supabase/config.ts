type SupabaseConfig = {
  url: string;
  key: string;
};

export function isSupabaseConfigured() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();
  return Boolean(url && key);
}

export function getSupabaseConfig(): SupabaseConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();

  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local, then restart Next.js."
    );
  }

  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") throw new Error();
  } catch {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL must be a valid http(s) project URL.");
  }

  return { url, key };
}

export function isMediaSupabaseConfigured(): boolean {
  const mediaUrl = (
    process.env.MEDIA_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_MEDIA_SUPABASE_URL
  )?.trim();
  const mediaKey = (
    process.env.MEDIA_SUPABASE_PUBLISHABLE_KEY ||
    process.env.MEDIA_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_MEDIA_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_MEDIA_SUPABASE_ANON_KEY
  )?.trim();
  if (mediaUrl && mediaKey) return true;
  return isSupabaseConfigured();
}

export function getMediaSupabaseConfig(): SupabaseConfig {
  const mediaUrl = (
    process.env.MEDIA_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_MEDIA_SUPABASE_URL
  )?.trim();
  const mediaKey = (
    process.env.MEDIA_SUPABASE_PUBLISHABLE_KEY ||
    process.env.MEDIA_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_MEDIA_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_MEDIA_SUPABASE_ANON_KEY
  )?.trim();

  if (!mediaUrl || !mediaKey) {
    return getSupabaseConfig();
  }

  try {
    const parsedUrl = new URL(mediaUrl);
    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") throw new Error();
  } catch {
    throw new Error("MEDIA_SUPABASE_URL must be a valid http(s) project URL.");
  }

  return { url: mediaUrl, key: mediaKey };
}
