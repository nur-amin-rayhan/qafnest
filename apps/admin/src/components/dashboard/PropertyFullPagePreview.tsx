"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Star, X } from "lucide-react";
import { getLocalizedSaudiCity, getNumericUnitCode, pickBilingualText } from "@qafnest/shared";
import { PropertyItem } from "./types";
import { groupAmenities } from "@/lib/amenities";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { PreviewTopBar } from "./preview/PreviewTopBar";
import { PreviewHeader } from "./preview/PreviewHeader";
import { PreviewTitleBar } from "./preview/PreviewTitleBar";
import { PreviewGallery } from "./preview/PreviewGallery";
import { PreviewGuaranteeAccordion } from "./preview/PreviewGuaranteeAccordion";
import { PreviewHostCard } from "./preview/PreviewHostCard";
import { PreviewContentTabs } from "./preview/PreviewContentTabs";
import { PreviewPricingSidebar } from "./preview/PreviewPricingSidebar";

import { adminPath } from "@/lib/adminUrl";
interface PropertyFullPagePreviewProps {
  property: PropertyItem | null;
  isOpen?: boolean;
  onClose: () => void;
  onApprove?: (id: string) => Promise<void> | void;
  onRequestRevisions?: (property: PropertyItem) => void;
  onReviewDeletionRequest?: (params: {
    requestId: string;
    action: "approve" | "reject";
    adminNotes?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  isStandalonePage?: boolean;
}

type TabType = "specification" | "reviews" | "location" | "terms";

export function PropertyFullPagePreview({
  property,
  isOpen = true,
  onClose,
  onApprove,
  onRequestRevisions,
  onReviewDeletionRequest,
}: PropertyFullPagePreviewProps) {
  const { lang: adminLang, dir: adminDir } = useAdminAuth();
  const [lang, setLang] = useState<"ar" | "en">(adminLang || "ar");
  const [deletionBusy, setDeletionBusy] = useState(false);
  const [deletionError, setDeletionError] = useState<string | null>(null);

  useEffect(() => {
    if (adminLang) setLang(adminLang);
  }, [adminLang]);
  const [activeTab, setActiveTab] = useState<TabType>("specification");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [videoIndex, setVideoIndex] = useState<number | null>(null);

  // Reservation simulation state
  const [nights, setNights] = useState(2);
  const [guestsCount, setGuestsCount] = useState(1);
  const [feeRule, setFeeRule] = useState<{
    feeMode: "percentage" | "fixed_amount";
    serviceFeePercent: number;
    fixedFeeAmountSar: number;
    vatRatePercent: number;
  }>({
    feeMode: "percentage",
    serviceFeePercent: 13,
    fixedFeeAmountSar: 0,
    vatRatePercent: 15,
  });

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    fetch(adminPath(`/api/admin/financials/fees?t=${Date.now()}`), { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.config) return;
        setFeeRule({
          feeMode: data.config.guestFeeMode === "fixed_amount" ? "fixed_amount" : "percentage",
          serviceFeePercent: Number(data.config.guestServiceFeePercent ?? 13),
          fixedFeeAmountSar: Number(data.config.guestFixedFeeAmountSar ?? 0),
          vatRatePercent: Number(data.config.vatRatePercent ?? 15),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen]);

  // Images & Videos setup
  const images = (property?.images && property.images.length > 0 ? property.images : []).filter(Boolean);
  const videos = (property?.videos && property.videos.length > 0 ? property.videos : []).filter(Boolean);

  // Preserve admin system language and direction on exit
  const handleExitPreview = useCallback(() => {
    try {
      if (typeof document !== "undefined") {
        document.documentElement.lang = adminLang;
        document.documentElement.dir = adminDir;
      }
    } catch {}
    onClose();
  }, [adminLang, adminDir, onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxIndex !== null || videoIndex !== null) return;
        handleExitPreview();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      try {
        if (typeof document !== "undefined") {
          document.documentElement.lang = adminLang;
          document.documentElement.dir = adminDir;
        }
      } catch {}
    };
  }, [adminLang, adminDir, handleExitPreview, lightboxIndex, videoIndex]);

  if (!isOpen || !property) return null;

  const isApproved = property.status === "approved" || property.is_approved;
  const isUnpublished = !isApproved;

  // Bilingual helper
  const t = (ar: string, en: string) => (lang === "ar" ? ar : en);

  // Title & Categorization
  const title = pickBilingualText(lang, property.title, property.title_ar, lang === "ar" ? "عقار" : "Property");
  const categoryName = property.category_name || property.category || "—";
  const cityName =
    property.city || property.city_name
      ? getLocalizedSaudiCity(property.city || property.city_name, lang)
      : "—";
  const district = pickBilingualText(lang, property.district, property.district_ar, cityName);
  const basePrice = Number(property.base_price ?? 0);
  const originalPrice = basePrice;
  const hasDiscount = false;
  const discountPercent = 0;

  // Capacity & Specs
  const areaSqm = property.area_sqm || 0;
  const bedrooms = property.bedrooms_count || 0;
  const bathrooms = property.bathrooms_count || bedrooms;
  const livingRooms = property.living_rooms_count || 0;
  const capacity =
    Number(property.capacity) > 0
      ? Number(property.capacity)
      : areaSqm
        ? Math.max(2, Math.round(areaSqm / 30))
        : Math.max(1, bedrooms * 2);
  const numericUnit = getNumericUnitCode(property.id);
  const unitReference = property.tourism_license_number
    ? `${numericUnit} · LIC-${property.tourism_license_number}`
    : numericUnit;

  // Amenities
  const hasPool = Boolean(property.features?.some((f) => f.toLowerCase().includes("pool") || f.toLowerCase().includes("مسبح")));
  const categorizedAmenities = groupAmenities(property.features || [], hasPool);

  // Financial calculations synchronized with dynamic platform fee rules
  const subtotal = Math.round(basePrice * nights * 100) / 100;
  const serviceFee =
    feeRule.feeMode === "fixed_amount"
      ? Math.round(Math.max(0, feeRule.fixedFeeAmountSar) * 100) / 100
      : Math.round(subtotal * (feeRule.serviceFeePercent / 100) * 100) / 100;
  const vat = Math.round((subtotal + serviceFee) * (feeRule.vatRatePercent / 100) * 100) / 100;
  const estimatedTotal = Math.round((subtotal + serviceFee + vat) * 100) / 100;
  const splitInstallment = (estimatedTotal / 4).toFixed(2);

  return (
    <div
      className={`fixed inset-y-0 end-0 start-0 xl:start-64 z-[45] overflow-y-auto bg-white text-gray-900 dark:bg-[#08070D] dark:text-gray-100 ${
        lang === "ar" ? "rtl" : "ltr"
      }`}
      dir={lang === "ar" ? "rtl" : "ltr"}
      role="dialog"
      aria-modal="true"
    >
      {/* 1. Admin Moderation Top Bar */}
      <PreviewTopBar
        lang={lang}
        setLang={setLang}
        property={property}
        isApproved={Boolean(isApproved)}
        isUnpublished={isUnpublished}
        onApprove={onApprove}
        onRequestRevisions={onRequestRevisions}
        handleExitPreview={handleExitPreview}
        t={t}
      />

      {/* 2. Guest Portal Navbar Simulation */}
      <PreviewHeader cityName={cityName} capacity={capacity} t={t} />

      {/* 2B. Pending Host Listing Removal Request Banner */}
      {property.pending_deletion_request?.status === "pending" && onReviewDeletionRequest && (
        <div className="mx-auto max-w-[1360px] px-4 pt-5 sm:px-6 lg:px-8">
          <div className="rounded-2xl border-2 border-amber-400/80 bg-amber-50 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-sm">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-600 text-white uppercase">
                  {t("طلب حذف عقار من المضيف", "Host Listing Removal Request")}
                </span>
                <span className="text-xs font-extrabold text-amber-950">
                  {lang === "ar"
                    ? property.pending_deletion_request.reasonLabelAr
                    : property.pending_deletion_request.reasonLabelEn}
                </span>
              </div>
              <p className="text-xs text-amber-900/90 leading-relaxed">
                {property.pending_deletion_request.reasonDetails}
              </p>
              {!property.pending_deletion_request.eligibleToDelete && (
                <p className="text-xs font-bold text-rose-700">
                  {t(
                    `الحذف محظور مؤقتاً لوجود ${property.pending_deletion_request.activeBookingsCount} حجوزات نشطة أو غير مكتملة.`,
                    `Auto-delete is blocked while ${property.pending_deletion_request.activeBookingsCount} active or unsettled reservations exist.`
                  )}
                </p>
              )}
              {deletionError && (
                <p className="text-xs font-bold text-rose-700">{deletionError}</p>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
              <button
                type="button"
                disabled={deletionBusy}
                onClick={async () => {
                  const req = property.pending_deletion_request;
                  if (!req) return;
                  const reason = window.prompt(
                    t(
                      "اكتب سبب رفض طلب الحذف (5 أحرف على الأقل):",
                      "Enter reason for declining this removal request (min 5 characters):"
                    )
                  );
                  if (!reason || reason.trim().length < 5) return;
                  setDeletionBusy(true);
                  setDeletionError(null);
                  const res = await onReviewDeletionRequest({
                    requestId: req.id,
                    action: "reject",
                    adminNotes: reason.trim(),
                  });
                  setDeletionBusy(false);
                  if (!res.ok) setDeletionError(res.error || "Failed to decline request.");
                }}
                className="h-9 px-3.5 rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-xs font-extrabold transition cursor-pointer disabled:opacity-50"
              >
                {t("رفض الطلب", "Decline Request")}
              </button>
              <button
                type="button"
                disabled={deletionBusy || !property.pending_deletion_request.eligibleToDelete}
                onClick={async () => {
                  const req = property.pending_deletion_request;
                  if (!req) return;
                  if (
                    !window.confirm(
                      t(
                        `هل تريد الموافقة على حذف العقار "${title}" نهائياً؟`,
                        `Approve removal request and permanently delete "${title}"?`
                      )
                    )
                  ) {
                    return;
                  }
                  setDeletionBusy(true);
                  setDeletionError(null);
                  const res = await onReviewDeletionRequest({
                    requestId: req.id,
                    action: "approve",
                  });
                  setDeletionBusy(false);
                  if (!res.ok) setDeletionError(res.error || "Failed to delete property.");
                }}
                className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow-xs"
              >
                {deletionBusy
                  ? t("جاري الحذف...", "Deleting...")
                  : t("موافقة وحذف العقار نهائياً", "Approve & Delete Property")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Main Guest Portal Canvas */}
      <main className="mx-auto max-w-[1360px] px-4 pb-24 pt-6 sm:px-6 lg:px-8">
        {/* Title, Badges, Breadcrumbs & Save/Share */}
        <PreviewTitleBar
          property={property}
          title={title}
          categoryName={categoryName}
          cityName={cityName}
          district={district}
          unitReference={unitReference}
          capacity={capacity}
          areaSqm={areaSqm}
          videosCount={videos.length}
          isUnpublished={isUnpublished}
          lang={lang}
          t={t}
        />

        {/* 4. Full Hero Photo & Video Tour Gallery & Lightbox */}
        <PreviewGallery
          images={images}
          videos={videos}
          title={title}
          lightboxIndex={lightboxIndex}
          setLightboxIndex={setLightboxIndex}
          videoIndex={videoIndex}
          setVideoIndex={setVideoIndex}
          t={t}
        />

        {/* 5. Two-Column Layout */}
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
          {/* Left Column: Details & Tabs */}
          <div className="min-w-0">
            {/* QafNest Guarantee Accordion */}
            <PreviewGuaranteeAccordion
              tourismLicenseNumber={property.tourism_license_number}
              t={t}
            />

            {/* Description */}
            <section className="border-b border-violet-100/80 py-8 dark:border-violet-500/15">
              <h2 className="text-2xl font-extrabold tracking-tight text-gray-950 dark:text-white">
                {t("الوصف", "Description")}
              </h2>
              <p className="mt-4 max-w-4xl whitespace-pre-line text-sm leading-7 text-gray-600 dark:text-gray-300">
                {lang === "ar"
                  ? property.description_ar || property.description || "لا يوجد وصف مضاف بعد."
                  : property.description || property.description_ar || "No description provided yet."}
              </p>

              {hasDiscount && (
                <div className="mt-6 flex items-center justify-between rounded-3xl border border-rose-200/90 bg-[#FDF2F2] p-5 dark:border-rose-500/30 dark:bg-rose-950/25 shadow-xs">
                  <div>
                    <span className="text-base sm:text-lg font-black tracking-tight text-rose-600 dark:text-rose-400">
                      {discountPercent}% OFF
                    </span>
                    <p className="mt-0.5 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-200">
                      {t("المضيف يقدم خصماً خاصاً للحجوزات المبكرة", "Host offers a special discount for early booking")}
                    </p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100/80 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300 shrink-0">
                    <Star className="h-5 w-5 fill-violet-700 text-violet-700 dark:fill-violet-300 dark:text-violet-300" />
                  </div>
                </div>
              )}
            </section>

            {/* Host Section */}
            <PreviewHostCard
              hostId={property.host_id}
              hostName={property.host_name}
              tourismLicenseNumber={property.tourism_license_number}
              t={t}
            />

            {/* Content Tabs (Specs, Amenities, Reviews, Location, Terms) */}
            <PreviewContentTabs
              property={property}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              lang={lang}
              t={t}
              categoryName={categoryName}
              cityName={cityName}
              district={district}
              capacity={capacity}
              bedrooms={bedrooms}
              bathrooms={bathrooms}
              livingRooms={livingRooms}
              areaSqm={areaSqm}
              hasPool={hasPool}
              categorizedAmenities={categorizedAmenities}
            />
          </div>

          {/* Right Column: Pricing Simulator Sidebar */}
          <PreviewPricingSidebar
            isUnpublished={isUnpublished}
            basePrice={basePrice}
            originalPrice={originalPrice}
            hasDiscount={hasDiscount}
            discountPercent={discountPercent}
            nights={nights}
            setNights={setNights}
            guestsCount={guestsCount}
            setGuestsCount={setGuestsCount}
            capacity={capacity}
            splitInstallment={splitInstallment}
            subtotal={subtotal}
            serviceFee={serviceFee}
            vat={vat}
            estimatedTotal={estimatedTotal}
            t={t}
          />
        </div>
      </main>

      {/* 6. Footer Simulation */}
      <footer className="mt-20 border-t border-slate-200 dark:border-slate-800 bg-slate-50 py-10 dark:bg-[#06060B]">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white px-6 py-6 dark:bg-[#12101a] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="font-display font-black text-slate-900 dark:text-slate-100 text-lg">
                Qaf<span className="text-[#4F2396] dark:text-purple-400">Nest</span><span className="text-[#FF9750]">.</span>
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t(
                  "مؤسسة قاف نست (Qafnest Establishment) · سجل تجاري: 7037051153 · الرقم الضريبي: 311864954200003",
                  "Qafnest Establishment · CR: 7037051153 · VAT: 311864954200003"
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <a href="tel:+966576707709" className="text-[#4F2396] dark:text-purple-300 hover:underline">
                {t("الدعم: 0576707709", "Support: 0576707709")}
              </a>
              <span>•</span>
              <span>© {new Date().getFullYear()} QafNest</span>
            </div>
          </div>
        </div>
      </footer>

      {/* 7. Floating Quick Close Button */}
      <button
        type="button"
        onClick={handleExitPreview}
        className="fixed bottom-6 end-6 z-40 inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-[#0E0E1A]/95 hover:bg-rose-600 text-white px-4 py-2.5 text-xs font-bold shadow-2xl backdrop-blur-md transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-black/50"
        aria-label={t("إغلاق المعاينة والعودة إلى لوحة الإدارة", "Close preview and return to admin operations")}
        title={t("إغلاق المعاينة (Esc)", "Close preview (Esc)")}
      >
        <X className="h-4 w-4 shrink-0" />
        <span>{t("إغلاق المعاينة", "Close Preview")}</span>
      </button>
    </div>
  );
}
