import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { signPortalSessionToken } from "@qafnest/shared/portalSessionEdge";
import { registerPortalAccount } from "@qafnest/shared/portalRegistryStore";

function timingSafeTextEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Env-gated Email + Password login strictly for temporary OAuth / app review testing.
 * Completely disabled unless BOTH GOOGLE_REVIEW_HOST_EMAIL and GOOGLE_REVIEW_HOST_PASSWORD
 * are explicitly configured in server environment variables (e.g. Vercel).
 * Remove those env vars after verification is approved to disable immediately.
 */
export async function POST(request: NextRequest) {
  const configuredEmail = (process.env.GOOGLE_REVIEW_HOST_EMAIL || "").trim().toLowerCase();
  const configuredPassword = (process.env.GOOGLE_REVIEW_HOST_PASSWORD || "").trim();

  if (!configuredEmail || !configuredPassword) {
    return NextResponse.json(
      { error: "Reviewer login is not enabled." },
      { status: 404 }
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const submittedEmail =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const submittedPassword =
    typeof body.password === "string" ? body.password : "";

  if (
    !submittedEmail ||
    !submittedPassword ||
    !timingSafeTextEqual(submittedEmail, configuredEmail) ||
    !timingSafeTextEqual(submittedPassword, configuredPassword)
  ) {
    return NextResponse.json(
      { error: "Invalid credentials." },
      { status: 401 }
    );
  }

  const reviewerHostId =
    (process.env.GOOGLE_REVIEW_HOST_ID || "").trim() ||
    "00000000-0000-0000-0000-000000000099";
  const reviewerHostName =
    (process.env.GOOGLE_REVIEW_HOST_NAME || "").trim() || "QafNest Review Host";

  await registerPortalAccount(reviewerHostId, "host", "supabase").catch(() => null);

  const signedToken = await signPortalSessionToken(
    {
      sub: reviewerHostId,
      role: "host",
      provider: "supabase",
      phone: null,
      email: configuredEmail,
      name: reviewerHostName,
    },
    86400
  );

  if (!signedToken) {
    return NextResponse.json(
      { error: "Session signing secret is not configured." },
      { status: 503 }
    );
  }

  const user = {
    id: reviewerHostId,
    email: configuredEmail,
    app_metadata: { provider: "email", role: "host", reviewer_session: true },
    user_metadata: { full_name: reviewerHostName, role: "host" },
    aud: "authenticated",
    created_at: new Date().toISOString(),
  };

  const profile = {
    id: reviewerHostId,
    full_name: reviewerHostName,
    phone: null,
    avatar_url: null,
    role: "host" as const,
  };

  const response = NextResponse.json({ success: true, user, profile });
  response.cookies.set("qafnest_has_host_session", signedToken, {
    httpOnly: true,
    path: "/",
    maxAge: 86400,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
