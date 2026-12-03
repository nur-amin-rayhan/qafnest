import crypto from "node:crypto";
import { buildPortalNotificationEmailHtml, sendEmail } from "./emailService";
import {
  appendPortalNotification,
  getHostNotificationPreferences,
  getPortalPushTokens,
  type ChannelDeliveryStatus,
  type HostNotificationPreferences,
  type NotificationEventType,
  type NotificationPortal,
  type PortalNotificationItem,
} from "./notificationStore";

export interface DispatchNotificationInput {
  portal: NotificationPortal;
  userId: string;
  eventType: NotificationEventType;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
  url?: string;
  recipientEmail?: string | null;
  recipientPhone?: string | null;
}

function isEventEnabledForHost(
  prefs: HostNotificationPreferences,
  eventType: NotificationEventType
): boolean {
  switch (eventType) {
    case "new_booking":
    case "booking_cancelled":
      return prefs.newBookingAlert;
    case "guest_message":
      return prefs.guestMessageAlert;
    case "payout":
      return prefs.payoutAlert;
    case "review":
      return prefs.reviewAlert;
    case "system_test":
    case "admin_alert":
    case "review_reply":
      return true;
    default:
      return true;
  }
}

async function getFcmAccessToken(): Promise<{ projectId: string; accessToken: string } | null> {
  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT || "").trim();
  if (!rawJson) return null;

  try {
    const parsed = JSON.parse(rawJson) as {
      project_id?: string;
      client_email?: string;
      private_key?: string;
    };
    const projectId = parsed.project_id || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "";
    const clientEmail = parsed.client_email || "";
    const privateKey = (parsed.private_key || "").replace(/\\n/g, "\n");
    if (!projectId || !clientEmail || !privateKey) return null;

    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
    const claim = Buffer.from(
      JSON.stringify({
        iss: clientEmail,
        scope: "https://www.googleapis.com/auth/firebase.messaging",
        aud: "https://oauth2.googleapis.com/token",
        iat: now,
        exp: now + 3600,
      })
    ).toString("base64url");

    const signer = crypto.createSign("RSA-SHA256");
    signer.update(`${header}.${claim}`);
    const signature = signer.sign(privateKey, "base64url");
    const jwt = `${header}.${claim}.${signature}`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: jwt,
      }).toString(),
    });
    if (!tokenRes.ok) return null;
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) return null;
    return { projectId, accessToken: tokenData.access_token };
  } catch {
    return null;
  }
}

async function sendFcmPushToTokens(params: {
  tokens: string[];
  title: string;
  body: string;
  url: string;
  tag: string;
}): Promise<ChannelDeliveryStatus["push"]> {
  if (params.tokens.length === 0) return "skipped_no_tokens";
  const fcmAuth = await getFcmAccessToken();
  if (!fcmAuth) return "skipped_no_fcm_config";

  try {
    const results = await Promise.all(
      params.tokens.map(async (token) => {
        const res = await fetch(
          `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(fcmAuth.projectId)}/messages:send`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${fcmAuth.accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              message: {
                token,
                notification: {
                  title: params.title,
                  body: params.body,
                },
                data: {
                  url: params.url,
                  tag: params.tag,
                  title: params.title,
                  body: params.body,
                },
                webpush: {
                  fcm_options: {
                    link: params.url,
                  },
                },
              },
            }),
          }
        );
        return res.ok;
      })
    );
    return results.some(Boolean) ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

async function sendSmsAlert(phone: string, body: string): Promise<ChannelDeliveryStatus["sms"]> {
  const sid = (process.env.TWILIO_ACCOUNT_SID || "").trim();
  const token = (process.env.TWILIO_AUTH_TOKEN || "").trim();
  const from = (process.env.TWILIO_FROM_NUMBER || "").trim();
  if (!sid || !token || !from) return "skipped_no_provider";
  const cleanPhone = phone.trim();
  if (!cleanPhone) return "skipped_no_recipient";

  try {
    const auth = Buffer.from(`${sid}:${token}`).toString("base64");
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: cleanPhone, From: from, Body: body }).toString(),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

async function sendWhatsAppAlert(phone: string, body: string): Promise<ChannelDeliveryStatus["whatsapp"]> {
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || "").trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || "").trim();
  if (!accessToken || !phoneNumberId) return "skipped_no_provider";
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return "skipped_no_recipient";

  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: digits,
        type: "text",
        text: { body },
      }),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

export function getChannelCapabilities() {
  const hasEmail = Boolean((process.env.RESEND_API_KEY || "").trim() || ((process.env.GMAIL_USER || "").trim() && (process.env.GMAIL_APP_PASSWORD || "").trim()));
  const hasFcmPush = Boolean((process.env.FIREBASE_SERVICE_ACCOUNT || "").trim());
  const hasSms = Boolean((process.env.TWILIO_ACCOUNT_SID || "").trim() && (process.env.TWILIO_AUTH_TOKEN || "").trim());
  const hasWhatsApp = Boolean((process.env.WHATSAPP_ACCESS_TOKEN || "").trim() && (process.env.WHATSAPP_PHONE_NUMBER_ID || "").trim());
  return {
    inApp: true,
    email: hasEmail,
    fcmServerPush: hasFcmPush,
    sms: hasSms,
    whatsapp: hasWhatsApp,
  };
}

export async function dispatchPortalNotification(
  input: DispatchNotificationInput
): Promise<PortalNotificationItem | null> {
  const url = input.url || "/";
  let allowInApp = true;
  let allowEmail = Boolean(input.recipientEmail);
  let allowPush = true;
  let allowSms = Boolean(input.recipientPhone);
  let allowWhatsapp = Boolean(input.recipientPhone);

  if (input.portal === "host") {
    const prefs = await getHostNotificationPreferences(input.userId);
    if (!isEventEnabledForHost(prefs, input.eventType)) {
      return null;
    }
    allowInApp = prefs.pushAlerts;
    allowPush = prefs.pushAlerts;
    allowEmail = prefs.emailAlerts;
    allowSms = prefs.smsAlerts;
    allowWhatsapp = prefs.whatsappAlerts;
  }

  const delivery: ChannelDeliveryStatus = {
    inApp: allowInApp ? "sent" : "disabled",
    email: !allowEmail
      ? "skipped_disabled"
      : !input.recipientEmail
      ? "skipped_no_recipient"
      : "failed",
    push: !allowPush ? "skipped_disabled" : "skipped_no_tokens",
    sms: !allowSms
      ? "skipped_disabled"
      : !input.recipientPhone
      ? "skipped_no_recipient"
      : "skipped_no_provider",
    whatsapp: !allowWhatsapp
      ? "skipped_disabled"
      : !input.recipientPhone
      ? "skipped_no_recipient"
      : "skipped_no_provider",
  };

  const tasks: Array<Promise<void>> = [];

  if (allowEmail && input.recipientEmail) {
    const portalBaseUrl =
      input.portal === "host"
        ? (process.env.NEXT_PUBLIC_HOST_URL || "https://host.qafnest.com").replace(/\/$/, "")
        : input.portal === "admin"
        ? (process.env.NEXT_PUBLIC_ADMIN_URL || "https://admin.qafnest.com").replace(/\/$/, "")
        : (process.env.NEXT_PUBLIC_GUEST_URL || process.env.NEXT_PUBLIC_APP_URL || "https://www.qafnest.com").replace(/\/$/, "");
    const actionHref = url.startsWith("http") ? url : `${portalBaseUrl}${url.startsWith("/") ? url : `/${url}`}`;

    tasks.push(
      sendEmail({
        to: input.recipientEmail,
        subject: `${input.titleEn} | ${input.titleAr}`,
        html: buildPortalNotificationEmailHtml({
          portal: input.portal,
          eventType: input.eventType,
          titleEn: input.titleEn,
          titleAr: input.titleAr,
          bodyEn: input.bodyEn,
          bodyAr: input.bodyAr,
          actionUrl: actionHref,
        }),
      })
        .then((res) => {
          delivery.email = res.success ? "sent" : "failed";
        })
        .catch(() => {
          delivery.email = "failed";
        })
    );
  }

  if (allowPush) {
    tasks.push(
      getPortalPushTokens(input.portal, input.userId).then(async (tokens) => {
        delivery.push = await sendFcmPushToTokens({
          tokens,
          title: input.titleEn,
          body: input.bodyEn,
          url,
          tag: `qafnest-${input.portal}-${input.eventType}`,
        });
      })
    );
  }

  if (allowSms && input.recipientPhone) {
    tasks.push(
      sendSmsAlert(input.recipientPhone, `${input.titleEn}: ${input.bodyEn}`).then((status) => {
        delivery.sms = status;
      })
    );
  }

  if (allowWhatsapp && input.recipientPhone) {
    tasks.push(
      sendWhatsAppAlert(input.recipientPhone, `${input.titleEn}\n${input.bodyEn}`).then((status) => {
        delivery.whatsapp = status;
      })
    );
  }

  await Promise.all(tasks);

  return appendPortalNotification({
    portal: input.portal,
    userId: input.userId,
    eventType: input.eventType,
    titleEn: input.titleEn,
    titleAr: input.titleAr,
    bodyEn: input.bodyEn,
    bodyAr: input.bodyAr,
    url,
    delivery,
  });
}
