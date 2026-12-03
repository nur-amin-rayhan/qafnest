import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  extractBilingualPropertyFields,
  extractExtendedLocationToExternalMeta,
  getNumericUnitCode,
  isMissingBilingualColumnError,
  parseExternalHostMeta,
  stripBilingualColumnsWithFallback,
} from "@qafnest/shared";
import {
  createOrUpdatePendingDeletionRequest,
  toDeletionRequestSummary,
  validateDeletionReasonInput,
} from "@qafnest/shared/propertyDeletionStore";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { verifyHostSession } from "@/lib/auth/serverAuth";
import { checkHostPropertyDeletionEligibility } from "@/lib/propertyDeletionCheck";

function getAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const { url } = getSupabaseConfig();
  if (!serviceKey || !url) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const propertyId = params.id;
  if (!propertyId) {
    return NextResponse.json({ code: "missing_property_id" }, { status: 400 });
  }

  const authUser = await verifyHostSession(request);
  if (!authUser) {
    return NextResponse.json(
      { code: "unauthorized", message: "Host authentication required." },
      { status: 401 }
    );
  }

  const supabase = getAdminClient();
  if (!supabase) {
    return NextResponse.json({ code: "database_not_configured" }, { status: 503 });
  }

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(propertyId);
    const lookupCol = isUuid ? "id" : "slug";

    const { data: prop, error } = await supabase
      .from("properties")
      .select("*")
      .eq(lookupCol, propertyId)
      .maybeSingle();

    if (error || !prop) {
      return NextResponse.json(
        { code: "property_not_found", message: error?.message || "Property not found" },
        { status: 404 }
      );
    }

    const isDevBypass =
      process.env.NODE_ENV !== "production" &&
      process.env.ALLOW_DEV_HOST_BYPASS === "true" &&
      (authUser.id === "00000000-0000-0000-0000-000000000002" ||
        authUser.id === "11111111-2222-4333-8444-555555555555" ||
        prop.host_id === "00000000-0000-0000-0000-000000000002" ||
        prop.host_id === "11111111-2222-4333-8444-555555555555");

    // Verify ownership (never allow unclaimed null host_id properties)
    if (!prop.host_id || (prop.host_id !== authUser.id && !isDevBypass)) {
      return NextResponse.json(
        { code: "forbidden", message: "You are not authorized to view this property." },
        { status: 403 }
      );
    }

    const enrichedProp = extractBilingualPropertyFields(prop as Record<string, unknown>);
    const meta = parseExternalHostMeta(enrichedProp.external_host_id);
    const admin_feedback = (prop.admin_feedback as string) || meta.admin_feedback;
    const rejection_reason = (prop.rejection_reason as string) || meta.rejection_reason;
    const reviewed_at = (prop.reviewed_at as string) || meta.reviewed_at;

    return NextResponse.json({
      property: {
        ...enrichedProp,
        admin_feedback,
        rejection_reason,
        reviewed_at,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { code: "server_error", message: err instanceof Error ? err.message : "Error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const propertyId = params.id;
  if (!propertyId) {
    return NextResponse.json({ code: "missing_property_id" }, { status: 400 });
  }

  const authUser = await verifyHostSession(request);
  if (!authUser) {
    return NextResponse.json(
      { code: "unauthorized", message: "Host authentication required." },
      { status: 401 }
    );
  }

  const supabase = getAdminClient();
  if (!supabase) {
    return NextResponse.json({ code: "database_not_configured" }, { status: 503 });
  }

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(propertyId);
    const lookupCol = isUuid ? "id" : "slug";

    // 1. Verify property exists and belongs to host
    const { data: existing, error: checkError } = await supabase
      .from("properties")
      .select("id, host_id, status, external_host_id")
      .eq(lookupCol, propertyId)
      .maybeSingle();

    if (checkError || !existing) {
      return NextResponse.json({ code: "property_not_found" }, { status: 404 });
    }

    const isDevBypass =
      process.env.NODE_ENV !== "production" &&
      process.env.ALLOW_DEV_HOST_BYPASS === "true" &&
      (authUser.id === "00000000-0000-0000-0000-000000000002" ||
        authUser.id === "11111111-2222-4333-8444-555555555555" ||
        existing.host_id === "00000000-0000-0000-0000-000000000002" ||
        existing.host_id === "11111111-2222-4333-8444-555555555555");

    if (!existing.host_id || (existing.host_id !== authUser.id && !isDevBypass)) {
      return NextResponse.json(
        { code: "forbidden", message: "You are not authorized to edit this property." },
        { status: 403 }
      );
    }

    const body = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ code: "invalid_payload" }, { status: 400 });
    }
    if (
      !body.tourism_license_number ||
      typeof body.tourism_license_number !== "string" ||
      !body.tourism_license_number.trim()
    ) {
      return NextResponse.json(
        {
          code: "missing_tourism_license",
          message: "Ministry of Tourism license number is required.",
        },
        { status: 400 }
      );
    }

    const nextBasePrice = Number(body.base_price ?? body.weekday_price);
    const nextWeekdayPrice = Number(body.weekday_price ?? body.base_price);
    const nextWeekendPrice = Number(body.weekend_price ?? body.weekday_price ?? body.base_price);
    if (
      !Number.isFinite(nextBasePrice) ||
      nextBasePrice <= 0 ||
      !Number.isFinite(nextWeekdayPrice) ||
      nextWeekdayPrice <= 0 ||
      !Number.isFinite(nextWeekendPrice) ||
      nextWeekendPrice <= 0
    ) {
      return NextResponse.json(
        { code: "invalid_price", message: "Nightly property prices must be positive numbers." },
        { status: 400 }
      );
    }
    if (body.lat !== undefined || body.lng !== undefined) {
      const latNum = Number(body.lat);
      const lngNum = Number(body.lng);
      if (
        !Number.isFinite(latNum) ||
        !Number.isFinite(lngNum) ||
        latNum < -90 ||
        latNum > 90 ||
        lngNum < -180 ||
        lngNum > 180
      ) {
        return NextResponse.json(
          { code: "invalid_coordinates", message: "Latitude and longitude must be valid coordinates." },
          { status: 400 }
        );
      }
    }

    // 2. Prepare updated fields with sanitization
    const fallbackTitle = (body.title || body.title_ar || "").trim();
    const fallbackDesc = (body.description || body.description_ar || "").trim();
    const fallbackDistrict = (body.district || body.district_ar || "").trim();
    const updatePayload: Record<string, any> = {
      title: fallbackTitle,
      title_ar: typeof body.title_ar === "string" ? body.title_ar.trim() : null,
      description: fallbackDesc,
      description_ar: typeof body.description_ar === "string" ? body.description_ar.trim() : null,
      category: body.category,
      category_name: body.category_name || body.category,
      city: body.city,
      city_name: body.city_name || body.city,
      state: typeof body.state === "string" ? body.state.trim() : null,
      state_ar: typeof body.state_ar === "string" ? body.state_ar.trim() : null,
      district: fallbackDistrict,
      district_ar: typeof body.district_ar === "string" ? body.district_ar.trim() : null,
      address: typeof body.address === "string" ? body.address.trim() : null,
      address_ar: typeof body.address_ar === "string" ? body.address_ar.trim() : null,
      street: typeof body.street === "string" ? body.street.trim() : null,
      street_ar: typeof body.street_ar === "string" ? body.street_ar.trim() : null,
      postal_code: typeof body.postal_code === "string" ? body.postal_code.trim() : null,
      google_maps_url: typeof body.google_maps_url === "string" ? body.google_maps_url.trim() : null,
      specs: body.specs,
      base_price: nextBasePrice,
      weekday_price: nextWeekdayPrice,
      weekend_price: nextWeekendPrice,
      tourism_license_number: body.tourism_license_number || null,
      is_licensed: Boolean(body.tourism_license_number),
      capacity: Math.max(1, Number(body.capacity ?? 4)),
      bedrooms_count: body.bedrooms_count !== undefined && body.bedrooms_count !== null ? Number(body.bedrooms_count) : 0,
      bathrooms_count: body.bathrooms_count !== undefined && body.bathrooms_count !== null ? Number(body.bathrooms_count) : 0,
      living_rooms_count: body.living_rooms_count !== undefined && body.living_rooms_count !== null ? Number(body.living_rooms_count) : 0,
      area_sqm: body.area_sqm !== undefined && body.area_sqm !== null ? Number(body.area_sqm) : 0,
      images: Array.isArray(body.images) ? body.images : [],
      ...(Array.isArray(body.videos) ? { videos: body.videos } : {}),
      features: Array.isArray(body.features) ? body.features : [],
      has_pool: Boolean(body.has_pool),
      self_checkin: Boolean(body.self_checkin),
      // Automatically reset status back to 'pending' for Admin re-approval upon editing!
      status: "pending",
      is_approved: false,
      updated_at: new Date().toISOString(),
    };

    if (typeof body.checkin_time === "string" && /^\d{2}:\d{2}/.test(body.checkin_time)) {
      updatePayload.checkin_time = body.checkin_time.slice(0, 5);
    }
    if (typeof body.checkout_time === "string" && /^\d{2}:\d{2}/.test(body.checkout_time)) {
      updatePayload.checkout_time = body.checkout_time.slice(0, 5);
    }
    if (body.custom_day_pricing && typeof body.custom_day_pricing === "object") {
      updatePayload.custom_day_pricing = body.custom_day_pricing;
    }

    if (body.lat !== undefined) updatePayload.lat = Number(body.lat);
    if (body.lng !== undefined) updatePayload.lng = Number(body.lng);

    const preparedUpdatePayload = extractExtendedLocationToExternalMeta(updatePayload, {
      existingExternalHostId: existing.external_host_id,
      clearReview: true,
    });

    let { data: updated, error: updateError } = await supabase
      .from("properties")
      .update(preparedUpdatePayload)
      .eq("id", existing.id)
      .select("*")
      .single();

    if (
      updateError &&
      (isMissingBilingualColumnError(updateError) ||
        /bathrooms_count|custom_day_pricing/i.test(updateError.message || ""))
    ) {
      const retryPayload = stripBilingualColumnsWithFallback(updatePayload, {
        existingExternalHostId: existing.external_host_id,
        clearReview: true,
      });
      delete retryPayload.bathrooms_count;
      delete retryPayload.custom_day_pricing;
      const retry = await supabase
        .from("properties")
        .update(retryPayload)
        .eq("id", existing.id)
        .select("*")
        .single();
      updated = retry.data;
      updateError = retry.error;
    }

    if (updateError) {
      console.error("[host properties PUT] update failed:", updateError);
      return NextResponse.json(
        { code: "property_update_failed", message: "Failed to update property." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      property: updated ? extractBilingualPropertyFields(updated as Record<string, unknown>) : updated,
    });
  } catch (err) {
    console.error("[host properties PUT] server error:", err);
    return NextResponse.json(
      { code: "server_error", message: "Failed to update property." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const propertyId = params.id;
  if (!propertyId) {
    return NextResponse.json({ code: "missing_property_id" }, { status: 400 });
  }

  const authUser = await verifyHostSession(request);
  if (!authUser) {
    return NextResponse.json(
      { code: "unauthorized", message: "Host authentication required." },
      { status: 401 }
    );
  }

  const supabase = getAdminClient();
  if (!supabase) {
    return NextResponse.json({ code: "database_not_configured" }, { status: 503 });
  }

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(propertyId);
    const lookupCol = isUuid ? "id" : "slug";

    const { data: existing, error: checkError } = await supabase
      .from("properties")
      .select("id, host_id, status, title, title_ar, city, city_name")
      .eq(lookupCol, propertyId)
      .maybeSingle();

    if (checkError || !existing) {
      return NextResponse.json({ code: "property_not_found", message: "Property not found." }, { status: 404 });
    }

    const isDevBypass =
      process.env.NODE_ENV !== "production" &&
      process.env.ALLOW_DEV_HOST_BYPASS === "true" &&
      (authUser.id === "00000000-0000-0000-0000-000000000002" ||
        authUser.id === "11111111-2222-4333-8444-555555555555" ||
        existing.host_id === "00000000-0000-0000-0000-000000000002" ||
        existing.host_id === "11111111-2222-4333-8444-555555555555");

    if (!existing.host_id || (existing.host_id !== authUser.id && !isDevBypass)) {
      return NextResponse.json(
        { code: "forbidden", message: "You are not authorized to delete this property." },
        { status: 403 }
      );
    }

    if (existing.status === "archived") {
      return NextResponse.json(
        { code: "property_already_archived", message: "Property is already archived." },
        { status: 409 }
      );
    }

    const canonicalPropertyId = String(existing.id);

    // 1. Strict guard: block deletion or removal request while any active/upcoming/unchecked-out/unsettled stay exists
    const { eligibility, error: eligibilityError } = await checkHostPropertyDeletionEligibility(
      supabase,
      canonicalPropertyId
    );
    if (eligibilityError) {
      console.error("[host properties DELETE] eligibility check failed:", eligibilityError);
      return NextResponse.json(
        { code: "bookings_check_failed", message: "Failed to verify active bookings." },
        { status: 500 }
      );
    }
    if (!eligibility.eligible) {
      return NextResponse.json(
        {
          code: "active_bookings_exist",
          message: eligibility.reasonEn,
          message_ar: eligibility.reasonAr,
          blockingBookings: eligibility.blockingBookings,
        },
        { status: 409 }
      );
    }

    // 2. Mandatory reason & Admin Review workflow (no unreviewed immediate host deletion)
    const body = (await request.json().catch(() => ({}))) as {
      reasonCode?: string;
      reasonDetails?: string;
    };
    const reasonCheck = validateDeletionReasonInput(body.reasonCode, body.reasonDetails);
    if (!reasonCheck.valid || !reasonCheck.option) {
      return NextResponse.json(
        {
          code: "reason_required",
          message: reasonCheck.errorEn || "Specific deletion reason is required for admin review.",
          message_ar: reasonCheck.errorAr || "يجب تحديد سبب حذف العقار وإرساله لمراجعة الإدارة.",
        },
        { status: 400 }
      );
    }

    const createdRequest = createOrUpdatePendingDeletionRequest({
      propertyId: canonicalPropertyId,
      unitCode: getNumericUnitCode(canonicalPropertyId),
      propertyTitle: String(existing.title || "Property"),
      propertyTitleAr: typeof existing.title_ar === "string" ? existing.title_ar : undefined,
      propertyCity: String(existing.city_name || existing.city || ""),
      hostId: authUser.id,
      hostName: authUser.name || undefined,
      hostPhone: authUser.phone || undefined,
      hostEmail: authUser.email || undefined,
      reasonCode: reasonCheck.option.code,
      reasonDetails: reasonCheck.cleanedDetails,
    });

    return NextResponse.json(
      {
        success: true,
        pendingReview: true,
        message:
          "Property removal request submitted for Admin review. Once approved, the listing will be automatically deleted.",
        message_ar:
          "تم رفع طلب حذف العقار لمراجعة الإدارة. عند الموافقة سيتم حذف العقار تلقائياً.",
        request: toDeletionRequestSummary(createdRequest),
      },
      { status: 202 }
    );
  } catch (err) {
    console.error("[host properties DELETE] server error:", err);
    return NextResponse.json(
      { code: "server_error", message: "Failed to submit deletion request." },
      { status: 500 }
    );
  }
}
