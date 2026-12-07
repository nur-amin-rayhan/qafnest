"use client";

import { useEffect, useState } from "react";
import { type Property } from "@/data/properties";
import {
  clearPropertyCache,
  getMemoryPropertiesSnapshot,
  listProperties,
  readSessionPropertiesSnapshot,
} from "@/lib/services/properties";
import { createClient } from "@/lib/supabase/client";

export function useProperties(initialProperties?: Property[]) {
  const initialMemory = getMemoryPropertiesSnapshot();
  const ssrSeed =
    initialProperties && initialProperties.length > 0 ? initialProperties : null;
  const seed = initialMemory ?? ssrSeed;
  const [properties, setProperties] = useState<Property[]>(() => seed ?? []);
  const [loading, setLoading] = useState<boolean>(() => !seed);

  useEffect(() => {
    let active = true;
    const warmSession = getMemoryPropertiesSnapshot() ?? readSessionPropertiesSnapshot();
    if (warmSession && warmSession.length > 0) {
      setProperties(warmSession);
      setLoading(false);
    }

    // If SSR already provided fresh properties, skip duplicate immediate fetch on mount
    if (!ssrSeed) {
      listProperties({ refresh: true }).then((result) => {
        if (!active) return;
        setProperties(result);
        setLoading(false);
      });
    }

    let supabase: ReturnType<typeof createClient> | undefined;
    try {
      supabase = createClient();
      const channel = supabase
        .channel("guest-approved-property-feed")
        .on("postgres_changes", { event: "*", schema: "public", table: "properties" }, () => {
          clearPropertyCache();
          void listProperties({ refresh: true }).then((result) => {
            if (active) setProperties(result);
          });
        })
        .subscribe();

      return () => {
        active = false;
        if (supabase) void supabase.removeChannel(channel);
      };
    } catch {
      // The bundled property catalog remains available without Supabase configuration.
    }
    return () => {
      active = false;
    };
  }, []);

  return { properties, loading };
}
