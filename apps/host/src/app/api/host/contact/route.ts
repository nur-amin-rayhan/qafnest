import { NextRequest, NextResponse } from "next/server";
import {
  hydrateContactInquiriesStore,
  persistContactInquiriesStore,
  submitContactInquiry,
} from "@qafnest/shared/contactInquiriesStore";
import { checkDistributedRateLimit } from "@qafnest/shared/rateLimiter";
import { extractClientIp } from "@qafnest/shared/signupSecurityStore";

export async function POST(request: NextRequest) {
  const clientIp = extractClientIp(request);
  const rl = await checkDistributedRateLimit(`host-contact:${clientIp}`, 5, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: "Too many contact requests. Please wait before trying again.",
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const locale = body.locale === "ar" ? "ar" : "en";

    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const email = String(body.email || "").trim();
    const subject = String(body.subject || "host_support").trim();
    const message = String(body.message || "").trim();

    if (!name || !phone || !message) {
      return NextResponse.json(
        {
          success: false,
          error:
            locale === "ar"
              ? "يرجى إدخال الاسم ورقم الجوال ونص الرسالة."
              : "Please enter your name, mobile number, and message.",
        },
        { status: 400 }
      );
    }

    const turnstileToken = String(body.turnstileToken || "");
    const turnstileSecret = (process.env.TURNSTILE_SECRET_KEY || "").trim();
    if (turnstileSecret) {
      if (!turnstileToken) {
        return NextResponse.json(
          {
            success: false,
            error:
              locale === "ar"
                ? "يرجى إكمال فحص التحقق الأمني."
                : "Please complete the security check before submitting.",
          },
          { status: 400 }
        );
      }

      try {
        const formData = new URLSearchParams();
        formData.append("secret", turnstileSecret);
        formData.append("response", turnstileToken);
        if (clientIp && clientIp !== "unknown") {
          formData.append("remoteip", clientIp);
        }
        const cfRes = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
          method: "POST",
          body: formData,
        });
        const cfData = (await cfRes.json().catch(() => ({}))) as { success?: boolean };
        if (!cfData?.success) {
          return NextResponse.json(
            {
              success: false,
              error:
                locale === "ar"
                  ? "فشل التحقق الأمني، يرجى المحاولة مرة أخرى."
                  : "Security verification failed. Please try again.",
            },
            { status: 400 }
          );
        }
      } catch {
        return NextResponse.json(
          {
            success: false,
            error:
              locale === "ar"
                ? "تعذر الاتصال بخدمة التحقق الأمني."
                : "Unable to verify security check. Please try again.",
          },
          { status: 502 }
        );
      }
    }

    await hydrateContactInquiriesStore();
    const result = await submitContactInquiry({
      name,
      phone,
      email: email || undefined,
      subject,
      message,
      source: "contact_page",
      portal: "host",
      locale,
    });
    await persistContactInquiriesStore();

    return NextResponse.json({
      success: true,
      ticketNumber: result.inquiry.ticketNumber,
    });
  } catch (err) {
    console.error("[host-contact] Error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to submit inquiry." },
      { status: 500 }
    );
  }
}
