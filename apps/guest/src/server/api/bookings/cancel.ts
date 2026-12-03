import { NextRequest, NextResponse } from "next/server";
import { verifyGuestSession } from "@/lib/auth/serverAuth";
import { getAdminOrServerClient } from "@/lib/supabase/service";
import {
  calculateCancellationRefundQuote,
  createBookingRefundRecord,
  getBookingRefundRecord,
} from "@qafnest/shared/bookingRefundStore";
import { voidCancelledBookingPayout } from "@qafnest/shared/hostPayoutStore";
import { recordUserActivity } from "@qafnest/shared/userActivityStore";
import { QAFNEST_SUPPORT_CONTACT } from "@qafnest/shared";


export async function GET(
  request: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  const authUser = await verifyGuestSession(request);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await getAdminOrServerClient();
  const { data: booking, error } = await supabase
    .from("bookings")
    .select("id, booking_reference, total_price, status, payment_status, check_in, check_out, guest_id, auth_subject, created_at")
    .eq("booking_reference", ref)
    .maybeSingle();

  if (error || !booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  // Authorize: user must strictly own the booking via verified UID or verified phone
  const userMatches =
    booking.guest_id === authUser.id ||
    booking.auth_subject === authUser.id ||
    (authUser.isPhoneVerified && authUser.phone && booking.auth_subject === authUser.phone);

  if (!userMatches && authUser.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Not your booking" }, { status: 403 });
  }

  const quote = calculateCancellationRefundQuote({
    createdAt: booking.created_at,
    checkIn: booking.check_in,
    totalPrice: Number(booking.total_price || 0),
  });

  const existingRefund = getBookingRefundRecord(ref);

  return NextResponse.json({
    success: true,
    bookingRef: ref,
    status: booking.status,
    paymentStatus: booking.payment_status,
    totalPrice: Number(booking.total_price || 0),
    quote,
    existingRefund,
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  const authUser = await verifyGuestSession(request);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (authUser.role !== "admin") {
    return NextResponse.json(
      {
        code: "customer_support_required",
        error: `Self-service cancellation is disabled. Please contact QafNest Customer Support at ${QAFNEST_SUPPORT_CONTACT.displayPhone} (${QAFNEST_SUPPORT_CONTACT.supportEmail}) to cancel reservation #${ref}.`,
        errorAr: `الإلغاء الذاتي من بوابة الضيف غير متاح. يرجى التحدث مع خدمة عملاء قاف نست على الرقم ${QAFNEST_SUPPORT_CONTACT.displayPhone} لإلغاء الحجز رقم #${ref}.`,
        supportContact: QAFNEST_SUPPORT_CONTACT,
      },
      { status: 403 }
    );
  }

  const supabase = await getAdminOrServerClient();
  const { data: booking, error } = await supabase
    .from("bookings")
    .select("id, property_id, booking_reference, total_price, status, payment_status, check_in, check_out, guest_id, auth_subject, created_at, properties(id, title)")
    .eq("booking_reference", ref)
    .maybeSingle();

  if (error || !booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const userMatches =
    booking.guest_id === authUser.id ||
    booking.auth_subject === authUser.id ||
    (authUser.isPhoneVerified && authUser.phone && booking.auth_subject === authUser.phone);

  if (!userMatches && authUser.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Not your booking" }, { status: 403 });
  }

  if (booking.status === "cancelled") {
    return NextResponse.json({ error: "Booking is already cancelled." }, { status: 400 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {}

  const reason = String(body.reason || "Admin-processed booking cancellation");
  const wasPaid = booking.payment_status === "success" || booking.payment_status === "paid";

  const quote = calculateCancellationRefundQuote({
    createdAt: booking.created_at,
    checkIn: booking.check_in,
    totalPrice: Number(booking.total_price || 0),
  });

  const nextPaymentStatus =
    booking.payment_status === "initiated"
      ? "failed"
      : booking.payment_status;

  // 1. Update Supabase (guests can cancel bookings only via admin support)
  const { data: updated, error: updErr } = await supabase
    .from("bookings")
    .update({
      status: "cancelled",
      payment_status: nextPaymentStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", booking.id)
    .select("id, booking_reference, status, payment_status")
    .maybeSingle();

  if (updErr || !updated) {
    console.error("[bookings cancel] update failed:", updErr);
    return NextResponse.json({ error: "Failed to cancel booking." }, { status: 500 });
  }

  // Release overnight property_availability dates when no other active booking occupies them
  try {
    if (booking.property_id && booking.check_in && booking.check_out && booking.check_out > booking.check_in) {
      const startMs = Date.parse(`${booking.check_in}T00:00:00.000Z`);
      const endMs = Date.parse(`${booking.check_out}T00:00:00.000Z`);
      const numNights = Math.round((endMs - startMs) / 86_400_000);
      if (numNights > 0) {
        const { data: otherBookings } = await supabase
          .from("bookings")
          .select("check_in, check_out")
          .eq("property_id", booking.property_id)
          .in("status", ["confirmed", "checked_in", "completed"])
          .neq("id", booking.id);
        for (let i = 0; i < numNights; i++) {
          const dayIso = new Date(startMs + i * 86_400_000).toISOString().slice(0, 10);
          const stillOccupied = (otherBookings || []).some((ob) => ob.check_in <= dayIso && ob.check_out > dayIso);
          if (!stillOccupied) {
            await supabase
              .from("property_availability")
              .update({ is_available: true, updated_at: new Date().toISOString() })
              .eq("property_id", booking.property_id)
              .eq("date", dayIso);
          }
        }
      }
    }
  } catch {}

  // 2. Host payout adjustment & refund record only apply if a non-zero refund was approved
  if (quote.refundPercentage > 0) {
    voidCancelledBookingPayout(ref, quote.refundPercentage);
  }

  let refundRecord = null;
  if (wasPaid && quote.refundAmount > 0) {
    refundRecord = createBookingRefundRecord({
      bookingRef: ref,
      guestId: authUser.id,
      guestEmail: authUser.email || undefined,
      guestPhone: authUser.phone || undefined,
      totalBookingPrice: Number(booking.total_price || 0),
      refundAmount: quote.refundAmount,
      refundPercentage: quote.refundPercentage,
      penaltyAmount: quote.penaltyAmount,
      cancellationReason: reason,
      actor: "admin",
      policyTier: quote.policyTier,
    });
  }

  // 3. Log User Activity
  try {
    const propTitle = Array.isArray(booking.properties)
      ? booking.properties[0]?.title
      : (booking.properties as { title?: string } | null)?.title;

    recordUserActivity({
      userId: authUser.id,
      userName: authUser.email?.split("@")[0] || "Admin",
      role: "admin",
      category: "booking",
      action: "admin_cancelled_booking",
      title: `Cancelled booking #${ref}`,
      details: `${propTitle || "Property"} · Refund ${quote.refundAmount} SAR`,
      targetId: booking.id,
      targetLabel: ref,
      actor: authUser.email || "QafNest Support",
    });
  } catch {}

  void (async () => {
    try {
      const { dispatchPortalNotification } = await import("@qafnest/shared/notificationDispatcher");
      const propTitle = Array.isArray(booking.properties)
        ? booking.properties[0]?.title
        : (booking.properties as { title?: string } | null)?.title;
      const hostId = (booking as { host_id?: string | null }).host_id || "";
      const guestUserId =
        (booking as { guest_id?: string | null }).guest_id ||
        (booking as { auth_subject?: string | null }).auth_subject ||
        authUser.id;

      const tasks: Array<Promise<unknown>> = [
        dispatchPortalNotification({
          portal: "guest",
          userId: guestUserId,
          eventType: "booking_cancelled",
          titleEn: `Booking Cancelled · #${ref}`,
          titleAr: `تم إلغاء الحجز · #${ref}`,
          bodyEn: `Your reservation at ${propTitle || "Property"} has been cancelled.`,
          bodyAr: `تم إلغاء حجزك في ${propTitle || "العقار"}.`,
          url: "/en/my-bookings",
          recipientEmail: authUser.email,
          recipientPhone: authUser.phone,
        }),
        dispatchPortalNotification({
          portal: "admin",
          userId: "all",
          eventType: "booking_cancelled",
          titleEn: `Booking Cancelled · #${ref}`,
          titleAr: `إلغاء حجز · #${ref}`,
          bodyEn: `${propTitle || "Property"} · Refund ${quote.refundAmount} SAR.`,
          bodyAr: `${propTitle || "العقار"} · مبلغ الاسترداد ${quote.refundAmount} ر.س.`,
          url: "/bookings",
        }),
      ];

      if (hostId) {
        tasks.push(
          dispatchPortalNotification({
            portal: "host",
            userId: hostId,
            eventType: "booking_cancelled",
            titleEn: `Reservation Cancelled · #${ref}`,
            titleAr: `تم إلغاء حجز · #${ref}`,
            bodyEn: `Booking #${ref} at ${propTitle || "your property"} was cancelled.`,
            bodyAr: `تم إلغاء الحجز #${ref} في ${propTitle || "عقارك"}.`,
            url: "/en/app/reservations",
          })
        );
      }

      await Promise.all(tasks);
    } catch {}
  })();

  return NextResponse.json({
    success: true,
    message: `Booking #${ref} has been cancelled successfully.`,
    booking: updated,
    refund: refundRecord,
    quote,
  });
}
