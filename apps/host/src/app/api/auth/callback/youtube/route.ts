import { NextRequest, NextResponse } from "next/server";
import { escapeHtml } from "@qafnest/shared/escapeHtml";

const OAUTH_STATE_COOKIE = "qafnest_host_yt_oauth_state";
const OAUTH_RETURN_TO_COOKIE = "qafnest_host_yt_return_to";
const OAUTH_POPUP_COOKIE = "qafnest_host_yt_popup";
const OAUTH_VERIFIED_COOKIE = "qafnest_yt_oauth_verified";
const YOUTUBE_UPLOAD_SCOPE = "https://www.googleapis.com/auth/youtube.upload";

function sanitizeReturnTo(raw: string | undefined): string {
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

function renderCallbackPage(title: string, bodyHtml: string, status = 200): NextResponse {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} · QafNest Host</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;padding:24px;">
  <div style="max-width:520px;width:100%;background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px rgba(15,23,42,0.06);">
    <div style="background:#3B1973;padding:22px 28px;color:#ffffff;">
      <div style="font-size:22px;font-weight:800;letter-spacing:-0.4px;">Qaf<span style="color:#c084fc;">Nest</span> Host</div>
      <div style="font-size:12px;opacity:0.85;margin-top:4px;text-transform:uppercase;letter-spacing:0.8px;">Official YouTube Channel Integration</div>
    </div>
    <div style="padding:28px;">
      ${bodyHtml}
    </div>
  </div>
</body>
</html>`;
  return new NextResponse(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const clientId = (process.env.YOUTUBE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.YOUTUBE_CLIENT_SECRET || "").trim();
  const redirectUri = resolveHostCallbackUri(request);

  const oauthError = url.searchParams.get("error");
  if (oauthError) {
    return renderCallbackPage(
      "Authorization Cancelled",
      `<h2 style="margin:0 0 10px;font-size:18px;color:#be123c;">Authorization Cancelled</h2>
       <p style="margin:0 0 16px;font-size:14px;color:#475569;">Google returned: <code>${escapeHtml(oauthError)}</code></p>
       <a href="/api/auth/youtube/connect" style="color:#4F2396;font-weight:700;font-size:14px;">Try Again</a>`,
      400
    );
  }

  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value || "";

  if (!code || !state || !expectedState || state !== expectedState) {
    return renderCallbackPage(
      "Invalid OAuth State",
      `<h2 style="margin:0 0 10px;font-size:18px;color:#be123c;">Invalid or Expired OAuth Session</h2>
       <p style="margin:0 0 16px;font-size:14px;color:#475569;">Please start the authorization flow from Host Settings.</p>
       <a href="/en/app/settings" style="color:#4F2396;font-weight:700;font-size:14px;">Return to Host Settings</a>`,
      400
    );
  }

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }).toString(),
  });

  const tokenData = (await tokenRes.json().catch(() => ({}))) as {
    access_token?: string;
    scope?: string;
    error_description?: string;
    error?: string;
  };

  if (!tokenRes.ok || !tokenData.access_token) {
    return renderCallbackPage(
      "Token Exchange Failed",
      `<h2 style="margin:0 0 10px;font-size:18px;color:#be123c;">OAuth Token Exchange Failed</h2>
       <p style="margin:0 0 16px;font-size:14px;color:#475569;">${escapeHtml(
         tokenData.error_description || tokenData.error || "Could not verify authorization code."
       )}</p>
       <a href="/api/auth/youtube/connect" style="color:#4F2396;font-weight:700;font-size:14px;">Try Again</a>`,
      400
    );
  }

  const isPopup = request.cookies.get(OAUTH_POPUP_COOKIE)?.value === "1";
  if (isPopup) {
    const popupRes = renderCallbackPage(
      "YouTube Authorization Confirmed",
      `<div style="display:inline-block;background:#dcfce7;color:#166534;font-size:12px;font-weight:800;padding:5px 12px;border-radius:999px;margin-bottom:12px;">
         ✓ OAUTH CONSENT CONFIRMED
       </div>
       <h1 style="margin:0 0 10px;font-size:20px;font-weight:800;color:#0f172a;">Google OAuth Authorization Confirmed</h1>
       <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#475569;">
         Authorized scope <code>${escapeHtml(tokenData.scope || YOUTUBE_UPLOAD_SCOPE)}</code>. Returning to your property video upload step…
       </p>
       <script>
         try {
           if (window.opener && !window.opener.closed) {
             window.opener.postMessage({ type: "qafnest_yt_oauth_connected" }, window.location.origin);
           }
         } catch (e) {}
         try {
           if (typeof BroadcastChannel !== "undefined") {
             var ch = new BroadcastChannel("qafnest_yt_oauth");
             ch.postMessage({ type: "qafnest_yt_oauth_connected" });
             ch.close();
           }
         } catch (e) {}
         try {
           localStorage.setItem("qafnest_yt_oauth_connected_at", String(Date.now()));
         } catch (e) {}
         setTimeout(function () { window.close(); }, 350);
       </script>`
    );
    popupRes.cookies.delete(OAUTH_STATE_COOKIE);
    popupRes.cookies.delete(OAUTH_RETURN_TO_COOKIE);
    popupRes.cookies.delete(OAUTH_POPUP_COOKIE);
    popupRes.cookies.set(OAUTH_VERIFIED_COOKIE, "1", {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return popupRes;
  }

  const returnTo = sanitizeReturnTo(request.cookies.get(OAUTH_RETURN_TO_COOKIE)?.value);
  if (returnTo) {
    const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;
    const targetUrl = new URL(returnTo, `${proto}://${host}`);
    targetUrl.searchParams.set("yt_oauth", "connected");
    const redirectRes = NextResponse.redirect(targetUrl.toString(), 302);
    redirectRes.cookies.delete(OAUTH_STATE_COOKIE);
    redirectRes.cookies.delete(OAUTH_RETURN_TO_COOKIE);
    redirectRes.cookies.set(OAUTH_VERIFIED_COOKIE, "1", {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return redirectRes;
  }

  const res = renderCallbackPage(
    "YouTube Authorization Confirmed",
    `<div style="display:inline-block;background:#dcfce7;color:#166534;font-size:12px;font-weight:800;padding:5px 12px;border-radius:999px;margin-bottom:12px;">
       ✓ OAUTH CONSENT CONFIRMED
     </div>
     <h1 style="margin:0 0 10px;font-size:20px;font-weight:800;color:#0f172a;">Google OAuth Authorization Confirmed</h1>
     <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#475569;">
       Google OAuth 2.0 consent and authorization-code exchange succeeded with scope <code>${escapeHtml(
         tokenData.scope || YOUTUBE_UPLOAD_SCOPE
       )}</code>. QafNest uploads use the channel credentials configured securely on the server; this browser callback does not store or replace the server refresh token.
     </p>
     <a href="/en/app/properties" style="display:inline-block;background:#4F2396;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:12px;">
       Go to My Properties &rarr;
     </a>`
  );
  res.cookies.delete(OAUTH_STATE_COOKIE);
  res.cookies.delete(OAUTH_RETURN_TO_COOKIE);
  res.cookies.set(OAUTH_VERIFIED_COOKIE, "1", {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
