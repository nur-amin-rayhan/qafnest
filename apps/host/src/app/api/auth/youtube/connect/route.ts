import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { escapeHtml } from "@qafnest/shared/escapeHtml";

const OAUTH_STATE_COOKIE = "qafnest_host_yt_oauth_state";
const OAUTH_RETURN_TO_COOKIE = "qafnest_host_yt_return_to";
const OAUTH_POPUP_COOKIE = "qafnest_host_yt_popup";
const YOUTUBE_UPLOAD_SCOPE = "https://www.googleapis.com/auth/youtube.upload";

function sanitizeReturnTo(raw: string | null): string {
  const val = (raw || "").trim();
  if (!val || !val.startsWith("/") || val.startsWith("//") || val.length > 500) {
    return "";
  }
  return val;
}

function resolveHostCallbackUri(request: NextRequest): string {
  const configured = (process.env.YOUTUBE_REDIRECT_URI || "").trim();
  if (configured) return configured;

  const url = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;
  return `${proto}://${host}/api/auth/callback/youtube`;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const clientId = (process.env.YOUTUBE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.YOUTUBE_CLIENT_SECRET || "").trim();
  const redirectUri = resolveHostCallbackUri(request);
  const rawGuestUrl = (process.env.NEXT_PUBLIC_GUEST_URL || "").trim().replace(/\/$/, "");
  const guestUrl =
    rawGuestUrl && !(process.env.NODE_ENV === "production" && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(rawGuestUrl))
      ? rawGuestUrl
      : "https://www.qafnest.com";

  if (!clientId || !clientSecret) {
    return NextResponse.json(
      { error: "YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET must be configured." },
      { status: 503 }
    );
  }

  const returnTo = sanitizeReturnTo(url.searchParams.get("returnTo"));
  const isPopup = url.searchParams.get("popup") === "1";

  if (url.searchParams.get("start") !== "1") {
    const startHref = returnTo
      ? `/api/auth/youtube/connect?start=1&returnTo=${encodeURIComponent(returnTo)}`
      : "/api/auth/youtube/connect?start=1";
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Connect Official YouTube Channel · QafNest Host</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;padding:24px;">
  <div style="max-width:520px;width:100%;background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px rgba(15,23,42,0.06);">
    <div style="background:#3B1973;padding:22px 28px;color:#ffffff;">
      <div style="font-size:22px;font-weight:800;letter-spacing:-0.4px;">Qaf<span style="color:#c084fc;">Nest</span> Host</div>
      <div style="font-size:12px;opacity:0.85;margin-top:4px;text-transform:uppercase;letter-spacing:0.8px;">Official YouTube Channel Integration</div>
    </div>
    <div style="padding:28px;">
      <h1 style="margin:0 0 10px;font-size:20px;font-weight:800;color:#0f172a;">Authorize QafNest YouTube Upload</h1>
      <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#475569;">
        Connect QafNest's official corporate YouTube channel via Google OAuth 2.0 (<code>youtube.upload</code> scope) so property hosts can upload walkthrough videos directly from the QafNest Host Portal.
      </p>
      <a href="${escapeHtml(startHref)}" style="display:inline-block;background:#4F2396;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:12px;">
        Continue with Google OAuth &rarr;
      </a>
    </div>
    <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:14px 28px;font-size:12px;color:#64748b;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
      <a href="${escapeHtml(guestUrl)}/en/privacy-policy" style="color:#4F2396;text-decoration:none;font-weight:600;">Privacy Policy</a>
      <a href="${escapeHtml(guestUrl)}/en/terms-and-conditions" style="color:#4F2396;text-decoration:none;font-weight:600;">Terms of Service</a>
    </div>
  </div>
</body>
</html>`;
    return new NextResponse(html, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const state = crypto.randomBytes(24).toString("hex");
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", YOUTUBE_UPLOAD_SCOPE);
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("hl", "en");

  const response = NextResponse.redirect(authUrl.toString(), 302);
  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  if (returnTo) {
    response.cookies.set(OAUTH_RETURN_TO_COOKIE, returnTo, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    });
  } else {
    response.cookies.delete(OAUTH_RETURN_TO_COOKIE);
  }
  if (isPopup) {
    response.cookies.set(OAUTH_POPUP_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    });
  } else {
    response.cookies.delete(OAUTH_POPUP_COOKIE);
  }
  return response;
}
