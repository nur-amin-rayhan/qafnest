import type { getAdminOrServerClient } from "@/lib/supabase/service";
import { dispatchPortalNotification } from "@qafnest/shared/notificationDispatcher";

type AdminDbClient = NonNullable<Awaited<ReturnType<typeof getAdminOrServerClient>>>;

async function resolveAuthContact(
  dbClient: AdminDbClient,
  userId?: string | null
): Promise<{ email?: string | null; phone?: string | null }> {
  if (!userId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    return {};
  }
  try {
    const [{ data: authRes }, { data: prof }] = await Promise.all([
      dbClient.auth.admin.getUserById(userId),
      dbClient.from("profiles").select("phone").eq("id", userId).maybeSingle(),
    ]);
    return {
      email: authRes?.user?.email || null,
      phone: authRes?.user?.phone || prof?.phone || null,
    };
  } catch {
    return {};
  }
}

export async function notifyBookingConfirmed(params: {
  dbClient: AdminDbClient;
  bookingRef: string;
  propertyId: string;
  propertyTitle: string;
  guestUserId?: string | null;
  guestName?: string | null;
  guestEmail?: string | null;
  guestPhone?: string | null;
  checkIn?: string | null;
  checkOut?: string | null;
  totalPrice: number;
}): Promise<void> {
  try {
    const [{ data: propRow }, guestContact] = await Promise.all([
      params.dbClient
        .from("properties")
        .select("host_id, title")
        .eq("id", params.propertyId)
        .maybeSingle(),
      resolveAuthContact(params.dbClient, params.guestUserId),
    ]);

    const hostId = propRow?.host_id ? String(propRow.host_id) : "";
    const propTitle = params.propertyTitle || propRow?.title || "QafNest Property";
    const guestEmail = params.guestEmail || guestContact.email || null;
    const guestPhone = params.guestPhone || guestContact.phone || null;
    const adminEmail =
      process.env.ADMIN_ALERT_EMAIL ||
      process.env.ADMIN_EMAIL ||
      process.env.RESEND_FROM_EMAIL ||
      "support@qafnest.com";

    const tasks: Array<Promise<unknown>> = [
      dispatchPortalNotification({
        portal: "admin",
        userId: "all",
        eventType: "new_booking",
        titleEn: `New Confirmed Booking · #${params.bookingRef}`,
        titleAr: `حجز جديد مؤكد · #${params.bookingRef}`,
        bodyEn: `${params.guestName || "Guest"} booked ${propTitle} (${params.totalPrice.toFixed(0)} SAR).`,
        bodyAr: `حجز ${params.guestName || "ضيف"} في ${propTitle} (${params.totalPrice.toFixed(0)} ر.س).`,
        url: "/bookings",
        recipientEmail: adminEmail,
      }),
    ];

    if (params.guestUserId || guestEmail) {
      tasks.push(
        dispatchPortalNotification({
          portal: "guest",
          userId: params.guestUserId || guestEmail || "guest",
          eventType: "new_booking",
          titleEn: `Booking Confirmed · #${params.bookingRef}`,
          titleAr: `تم تأكيد الحجز · #${params.bookingRef}`,
          bodyEn: `Your stay at ${propTitle} (${params.checkIn || ""} to ${params.checkOut || ""}) is confirmed.`,
          bodyAr: `تم تأكيد إقامتك في ${propTitle} (${params.checkIn || ""} إلى ${params.checkOut || ""}).`,
          url: "/en/my-bookings",
          recipientEmail: guestEmail,
          recipientPhone: guestPhone,
        })
      );
    }

    if (hostId) {
      const hostContact = await resolveAuthContact(params.dbClient, hostId);
      tasks.push(
        dispatchPortalNotification({
          portal: "host",
          userId: hostId,
          eventType: "new_booking",
          titleEn: `New Booking Confirmed · #${params.bookingRef}`,
          titleAr: `حجز جديد مؤكد · #${params.bookingRef}`,
          bodyEn: `${params.guestName || "Guest"} booked ${propTitle} for ${params.totalPrice.toFixed(0)} SAR (${params.checkIn || ""} – ${params.checkOut || ""}).`,
          bodyAr: `حجز ${params.guestName || "ضيف"} في ${propTitle} بمبلغ ${params.totalPrice.toFixed(0)} ر.س (${params.checkIn || ""} – ${params.checkOut || ""}).`,
          url: "/en/app/reservations",
          recipientEmail: hostContact.email,
          recipientPhone: hostContact.phone,
        })
      );
    }

    await Promise.all(tasks);
  } catch (err) {
    console.warn("[notifyBookingConfirmed] notice:", err);
  }
}
