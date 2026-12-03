import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminApi";
import {
  listPortalNotifications,
  markPortalNotificationsRead,
  registerPortalPushToken,
} from "@qafnest/shared/notificationStore";
import {
  dispatchPortalNotification,
  getChannelCapabilities,
} from "@qafnest/shared/notificationDispatcher";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const data = await listPortalNotifications("admin", "all", 40);
  return NextResponse.json({
    success: true,
    ...data,
    capabilities: getChannelCapabilities(),
  });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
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
        portal: "admin",
        userId: "all",
        token: body.token,
        userAgent: request.headers.get("user-agent") || undefined,
      });
      return NextResponse.json({ success: true, tokenCount: tokens.length });
    }

    if (body.action === "test") {
      const adminEmail =
        process.env.ADMIN_ALERT_EMAIL ||
        process.env.ADMIN_EMAIL ||
        process.env.RESEND_FROM_EMAIL ||
        "support@qafnest.com";
      const item = await dispatchPortalNotification({
        portal: "admin",
        userId: "all",
        eventType: "admin_alert",
        titleEn: "Admin Alert Test · QafNest Control",
        titleAr: "اختبار تنبيهات الإدارة · قاف نست",
        bodyEn: "Admin notification pipeline is active for bookings, cancellations, and reviews.",
        bodyAr: "منظومة تنبيهات الإدارة نشطة للحجوزات والإلغاءات والتقييمات.",
        url: "/overview",
        recipientEmail: adminEmail,
      });
      return NextResponse.json({
        success: true,
        item,
        capabilities: getChannelCapabilities(),
      });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    console.error("[admin notifications POST] error:", err);
    return NextResponse.json({ error: "Failed to process notification request." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Admin authentication required." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    markAll?: boolean;
  };
  const updated = await markPortalNotificationsRead({
    portal: "admin",
    userId: "all",
    id: body.id,
    markAll: body.markAll !== false && !body.id,
  });
  return NextResponse.json({ success: true, updated });
}
