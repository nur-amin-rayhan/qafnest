import { createClient } from "@supabase/supabase-js";
import type { CmsUserRecord } from "@/types/cms";

function getAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) return null;

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function splitFullName(fullName: string, email: string): { firstName: string; lastName: string } {
  const clean = fullName.trim();
  if (!clean) {
    const prefix = email.split("@")[0] || "Admin";
    return { firstName: prefix, lastName: "User" };
  }
  const parts = clean.split(/\s+/);
  return {
    firstName: parts[0] || "Admin",
    lastName: parts.slice(1).join(" ") || "User",
  };
}

/**
 * Pulls Supabase Auth admin users (app_metadata.role === "admin") into the CMS workspace users list
 * so users created directly in Supabase appear automatically in CMS Users & Roles.
 */
export async function pullSupabaseAdminUsersIntoCms(
  cmsUsers: CmsUserRecord[]
): Promise<CmsUserRecord[]> {
  const supabase = getAdminSupabaseClient();
  if (!supabase) return cmsUsers;

  try {
    const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });
    if (error || !data?.users) return cmsUsers;

    const existingByEmail = new Map<string, CmsUserRecord>();
    for (const u of cmsUsers) {
      if (u?.email) existingByEmail.set(u.email.trim().toLowerCase(), u);
    }

    const nextUsers = [...cmsUsers];
    const nowIso = new Date().toISOString();

    for (const sbUser of data.users) {
      const email = sbUser.email?.trim().toLowerCase();
      if (!email) continue;
      const appRole = String(sbUser.app_metadata?.role || "").toLowerCase();
      if (appRole !== "admin") continue;

      if (!existingByEmail.has(email)) {
        const metaName =
          String(sbUser.user_metadata?.full_name || sbUser.user_metadata?.name || "").trim();
        const { firstName, lastName } = splitFullName(metaName, email);

        const syncedRecord: CmsUserRecord = {
          id: `sb-${sbUser.id}`,
          email,
          firstName,
          lastName,
          role: "admin",
          phone: sbUser.phone || undefined,
          status: "active",
          createdAt: sbUser.created_at || nowIso,
          updatedAt: sbUser.updated_at || nowIso,
          notes: "Synced from Supabase Auth",
        };
        nextUsers.push(syncedRecord);
        existingByEmail.set(email, syncedRecord);
      }
    }

    return nextUsers;
  } catch (err) {
    console.warn("[CMS UserSync] pullSupabaseAdminUsersIntoCms warning:", err);
    return cmsUsers;
  }
}

/**
 * Pushes CMS Users & Roles changes to Supabase Auth & profiles table:
 * - Creates missing Supabase Auth users (with app_metadata.role = "admin")
 * - Updates existing users' app_metadata.role & full_name/phone in profiles
 */
export async function pushCmsUsersToSupabase(
  incomingUsers: CmsUserRecord[]
): Promise<void> {
  const supabase = getAdminSupabaseClient();
  if (!supabase || !Array.isArray(incomingUsers) || incomingUsers.length === 0) return;

  try {
    const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });
    if (error || !data?.users) return;

    const sbByEmail = new Map(
      data.users
        .filter((u) => Boolean(u.email))
        .map((u) => [u.email!.trim().toLowerCase(), u])
    );

    for (const cmsUser of incomingUsers) {
      const email = cmsUser?.email?.trim().toLowerCase();
      if (!email) continue;

      const fullName = `${cmsUser.firstName || ""} ${cmsUser.lastName || ""}`.trim() || email;
      const isSuspended = cmsUser.status === "suspended";
      const targetAppRole = isSuspended ? "suspended" : "admin";
      const existingSbUser = sbByEmail.get(email);

      if (existingSbUser) {
        const currentAppRole = existingSbUser.app_metadata?.role;
        if (currentAppRole !== targetAppRole || (cmsUser.password && cmsUser.password.length >= 6)) {
          await supabase.auth.admin.updateUserById(existingSbUser.id, {
            ...(cmsUser.password && cmsUser.password.length >= 6
              ? { password: cmsUser.password }
              : {}),
            app_metadata: {
              ...(existingSbUser.app_metadata || {}),
              role: targetAppRole,
              cms_role: cmsUser.role || "admin",
            },
            user_metadata: {
              ...(existingSbUser.user_metadata || {}),
              full_name: fullName,
            },
          });
        }

        await supabase
          .from("profiles")
          .upsert(
            {
              id: existingSbUser.id,
              email,
              full_name: fullName,
              ...(cmsUser.phone ? { phone: cmsUser.phone } : {}),
            },
            { onConflict: "id" }
          )
          .then(() => undefined, () => undefined);
      } else if (cmsUser.password && cmsUser.password.length >= 6 && !isSuspended) {
        const { data: created, error: createErr } = await supabase.auth.admin.createUser({
          email,
          password: cmsUser.password,
          email_confirm: true,
          app_metadata: {
            role: targetAppRole,
            cms_role: cmsUser.role || "admin",
          },
          user_metadata: {
            full_name: fullName,
          },
        });

        if (!createErr && created?.user) {
          await supabase
            .from("profiles")
            .upsert(
              {
                id: created.user.id,
                email,
                full_name: fullName,
                ...(cmsUser.phone ? { phone: cmsUser.phone } : {}),
              },
              { onConflict: "id" }
            )
            .then(() => undefined, () => undefined);
        }
      }
    }
  } catch (err) {
    console.warn("[CMS UserSync] pushCmsUsersToSupabase warning:", err);
  }
}
