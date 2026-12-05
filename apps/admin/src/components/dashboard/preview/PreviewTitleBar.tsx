"use client";

import React, { useState } from "react";
import {
  Check,
  ChevronRight,
  Copy,
  Film,
  Hash,
  Heart,
  MapPin,
  Maximize2,
  Share2,
  ShieldCheck,
  Star,
  Users,
  Zap,
} from "lucide-react";
import { PropertyItem } from "../types";

interface PreviewTitleBarProps {
  property: PropertyItem;
  title: string;
  categoryName: string;
  cityName: string;
  district: string;
  unitReference: string;
  capacity: number;
  areaSqm: number;
  videosCount?: number;
  isUnpublished: boolean;
  lang: "ar" | "en";
  t: (ar: string, en: string) => string;
}

export function PreviewTitleBar({
  property,
  title,
  categoryName,
  cityName,
  district,
  unitReference,
  capacity,
  areaSqm,
  videosCount = 0,
  isUnpublished,
  lang,
  t,
}: PreviewTitleBarProps) {
  const [shareNotice, setShareNotice] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareNotice(true);
      setTimeout(() => setShareNotice(false), 2000);
    } catch {
      setShareNotice(false);
    }
  };

  return (
    <div>
      {/* Breadcrumb Navigation */}
      <nav className="mb-4 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400" aria-label="Breadcrumb">
        <span>{t("الرئيسية", "Home")}</span>
        <ChevronRight className={`h-3.5 w-3.5 ${lang === "ar" ? "rotate-180" : ""}`} />
        <span className="text-violet-600 dark:text-violet-400 font-medium">{cityName}</span>
        <ChevronRight className={`h-3.5 w-3.5 ${lang === "ar" ? "rotate-180" : ""}`} />
        <span className="max-w-[40vw] truncate font-semibold text-gray-800 dark:text-gray-200">{title}</span>
      </nav>

      {/* Title, Badges & Actions (Mirrored 1:1 with Guest PropertyHeaderSection) */}
      <div className="flex flex-col gap-4 border-b border-gray-100 pb-5 dark:border-white/10 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 flex-1">
          {/* Prominent High-Visibility Badges Row */}
          <div className="mb-3 flex flex-wrap items-center gap-2 sm:gap-2.5">
            {/* Sequential Numeric Unit Code Badge */}
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200/90 bg-violet-50/90 px-3 py-1.5 text-xs font-black text-[#4F2396] shadow-2xs dark:border-violet-500/30 dark:bg-violet-950/40 dark:text-violet-300">
              <Hash className="h-3.5 w-3.5 text-[#FF9750]" />
              <span>{t("الوحدة", "Unit")}</span>
              <span className="font-mono text-xs font-black tracking-wide text-slate-900 dark:text-white">
                #{unitReference}
              </span>
            </span>

            {/* Category Badge */}
            <span className="rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-black text-slate-800 shadow-2xs dark:border-white/10 dark:bg-white/5 dark:text-white">
              {categoryName}
            </span>

            {/* Licensed Stay Badge */}
            {property.tourism_license_number && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-black text-emerald-800 shadow-2xs dark:border-emerald-500/20 dark:bg-emerald-950/40 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>{t("مرخص من وزارة السياحة", "MOT Licensed")}</span>
              </span>
            )}

            {/* Instant Booking Badge */}
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-fuchsia-200 bg-fuchsia-50 px-3 py-1.5 text-xs font-black text-fuchsia-800 shadow-2xs dark:border-fuchsia-500/20 dark:bg-fuchsia-950/40 dark:text-fuchsia-300">
              <Zap className="h-3.5 w-3.5 text-[#4F2396] dark:text-fuchsia-300" />
              <span>{t("حجز فوري", "Instant Booking")}</span>
            </span>

            {/* Video Tour Badge */}
            {videosCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200/90 bg-amber-50/90 px-3 py-1.5 text-xs font-black text-amber-800 shadow-2xs dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300">
                <Film className="h-3.5 w-3.5 text-[#FF9750]" />
                <span>{t(`جولة فيديو (${videosCount})`, videosCount > 1 ? `Video Tour (${videosCount})` : "Video Tour")}</span>
              </span>
            )}

            {/* Under Review Badge */}
            {isUnpublished && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/50 bg-amber-500/20 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-300 shadow-2xs">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                </span>
                <span>{t("قيد المراجعة • غير منشور", "Under Review • Unpublished")}</span>
              </span>
            )}
          </div>

          {/* Main Title */}
          <h1 className="font-display text-2xl font-black tracking-tight text-gray-950 dark:text-white sm:text-3xl lg:text-4xl">
            {title}
          </h1>

          {/* Unified High-Visibility Key Property Metrics (Minimalist Gathern/Airbnb Style) */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 max-w-3xl">
            {/* 1. Rating Card */}
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-[#110F18] transition hover:border-slate-300">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-500 dark:bg-amber-950/40 dark:text-amber-400">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {t("التقييم", "Rating")}
                </div>
                <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white whitespace-nowrap">
                  <span className="text-xs font-bold text-slate-500">{t("جديد", "New")}</span>
                </div>
              </div>
            </div>

            {/* 2. Unit Area Card */}
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-[#110F18] transition hover:border-slate-300">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-purple-50 text-[#4F2396] dark:bg-purple-950/40 dark:text-purple-300">
                <Maximize2 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {t("المساحة", "Area")}
                </div>
                <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white whitespace-nowrap">
                  {areaSqm} <span className="text-[11px] font-bold text-slate-500">m²</span>
                </div>
              </div>
            </div>

            {/* 3. Capacity Card */}
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-[#110F18] transition hover:border-slate-300">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-purple-50 text-[#4F2396] dark:bg-purple-950/40 dark:text-purple-300">
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {t("السعة", "Capacity")}
                </div>
                <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white whitespace-nowrap">
                  {t(`حتى ${capacity} ضيوف`, `Up to ${capacity} Guests`)}
                </div>
              </div>
            </div>

            {/* 4. Location Card */}
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-[#110F18] transition hover:border-slate-300">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-500 dark:bg-rose-950/40 dark:text-rose-400">
                <MapPin className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {t("الموقع", "Location")}
                </div>
                <div className="truncate text-xs sm:text-sm font-black text-slate-900 dark:text-white" title={district}>
                  {district}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 rounded-2xl border border-violet-200/80 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 shadow-xs transition hover:border-violet-400 hover:text-violet-700 dark:border-violet-500/25 dark:bg-[#12101a] dark:text-gray-200 cursor-pointer"
          >
            {shareNotice ? (
              <Check className="h-4 w-4 text-emerald-500" />
            ) : (
              <Share2 className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            )}
            <span>{shareNotice ? t("تم النسخ", "Copied") : t("مشاركة", "Share")}</span>
            {shareNotice && <Copy className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setIsWishlisted(!isWishlisted)}
            className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold shadow-xs transition cursor-pointer ${
              isWishlisted
                ? "border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-400/30 dark:bg-rose-400/10 dark:text-rose-300"
                : "border-violet-200/80 bg-white text-gray-700 hover:border-violet-400 dark:border-violet-500/25 dark:bg-[#12101a] dark:text-gray-200"
            }`}
          >
            <Heart
              className={`h-4 w-4 ${
                isWishlisted ? "fill-current" : "text-violet-600 dark:text-violet-400"
              }`}
            />
            <span>{t("حفظ", "Save")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

