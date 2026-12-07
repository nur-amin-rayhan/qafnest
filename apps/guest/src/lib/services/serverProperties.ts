import { type Property } from "@/data/properties";
import { isMissingBilingualColumnError } from "@qafnest/shared";
import { createClient } from "@/lib/supabase/server";
import {
  BILINGUAL_SELECT_FIELDS,
  LEGACY_SELECT_FIELDS,
  mapPropertyRow,
  type PropertyRow,
} from "@/lib/services/properties";

/**
 * Server-side fetcher for approved properties so the homepage SSR HTML includes
 * initial property cards and LCP imagery immediately without waiting for client hydration.
 */
export async function getServerInitialProperties(): Promise<Property[]> {
  try {
    const supabase = await createClient();
    const initial = await supabase
      .from("properties")
      .select(BILINGUAL_SELECT_FIELDS)
      .eq("is_approved", true)
      .or("status.is.null,status.not.in.(archived,rejected,draft)")
      .order("created_at", { ascending: false })
      .limit(60);

    let data = initial.data as PropertyRow[] | null;
    let error = initial.error;

    if (error && isMissingBilingualColumnError(error)) {
      const retry = await supabase
        .from("properties")
        .select(LEGACY_SELECT_FIELDS)
        .eq("is_approved", true)
        .or("status.is.null,status.not.in.(archived,rejected,draft)")
        .order("created_at", { ascending: false })
        .limit(60);
      data = retry.data as PropertyRow[] | null;
      error = retry.error;
    }

    if (error || !Array.isArray(data)) return [];
    return data.map((row) => mapPropertyRow(row));
  } catch {
    return [];
  }
}
