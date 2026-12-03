import { NextRequest, NextResponse } from "next/server";
import { verifyGuestSession } from "@/lib/auth/serverAuth";
import {
  listPortalNotifications,
  markPortalNotificationsRead,
  registerPortalPushToken,
} from "@qafnest/shared/notificationStore";
import {
  dispatchPortalNotification,
  getChannelCapabilities,
} from "@qafnest/shared/notificationDispatcher";

export async function GET(request: NextRequest) {
  const authUser = await verifyGuestSession(request);
  if (!authUser) {
    return NextResponse.json({ error: "Guest authentication required." }, { status: 401 });
  }

  const data = await listPortalNotifications("guest", authUser.id, 30);
  return NextResponse.json({
    success: true,
    ...data,
    capabilities: getChannelCapabilities(),
  });
}

export async function POST(request: NextRequest) {
  const authUser = await verifyGuestSession(request);
  if (!authUser) {
    return NextResponse.json({ error: "Guest authentication required." }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      action?: string;
      token?: string;
    };

    if (body.action === "register_token") {
      if (!body.token || typeof body.token !== "string") {
        return NextResponse.json({ error: "FCM token is required." }, { status: 400 });
      }
      const tokens = await registerPortalPushToken({
        portal: "guest",
        userId: authUser.id,
        token: body.token,
        userAgent: request.headers.get("user-agent") || undefined,
      });
      return NextResponse.json({ success: true, tokenCount: tokens.length });
    }

    if (body.action === "test") {
      const item = await dispatchPortalNotification({
        portal: "guest",
        userId: authUser.id,
        eventType: "system_test",
        titleEn: "Guest Notification Test · QafNest",
        titleAr: "اختبار إشعارات الضيف · قاف نست",
        bodyEn: "Your Guest booking & check-in alerts are active and working.",
        bodyAr: "إشعارات الحجوزات والدخول الذكي الخاصة بك مفعّلة وتعمل بنجاح.",
        url: "/en/my-bookings",
        recipientEmail: authUser.email,
        recipientPhone: authUser.phone,
      });
      return NextResponse.json({
        success: true,
        item,
        capabilities: getChannelCapabilities(),
      });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    console.error("[guest notifications POST] error:", err);
    return NextResponse.json({ error: "Failed to process notification request." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const authUser = await verifyGuestSession(request);
  if (!authUser) {
    return NextResponse.json({ error: "Guest authentication required." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    markAll?: boolean;
  };
  const updated = await markPortalNotificationsRead({
    portal: "guest",
    userId: authUser.id,
    id: body.id,
    markAll: body.markAll !== false && !body.id,
  });
  return NextResponse.json({ success: true, updated });
}
