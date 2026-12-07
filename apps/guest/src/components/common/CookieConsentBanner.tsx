"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { localizePath } from "@/lib/localization/localeHelper";

const CONSENT_STORAGE_KEY = "qafnest_cookie_consent_v1";
const CONSENT_COOKIE_NAME = "qafnest_cookie_consent";
export const OPEN_COOKIE_PREFERENCES_EVENT = "qafnest:open-cookie-preferences";

export interface CookieConsentState {
  essential: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: number;
}

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

function readStoredConsent(): CookieConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (typeof parsed?.analytics === "boolean" && typeof parsed?.marketing === "boolean") {
      return {
        essential: true,
        analytics: parsed.analytics,
        marketing: parsed.marketing,
        updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
      };
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function persistConsent(state: CookieConsentState) {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
  try {
    const summary = state.analytics && state.marketing ? "all" : state.analytics ? "analytics" : "necessary";
    document.cookie = `${CONSENT_COOKIE_NAME}=${summary}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // Ignore cookie errors
  }
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "qafnest_cookie_consent_update",
      analytics_storage: state.analytics ? "granted" : "denied",
      ad_storage: state.marketing ? "granted" : "denied",
      ad_user_data: state.marketing ? "granted" : "denied",
      ad_personalization: state.marketing ? "granted" : "denied",
      functionality_storage: "granted",
      security_storage: "granted",
    });
  } catch {
    // Non-fatal
  }
}

export default function CookieConsentBanner() {
  const { language } = useApp();
  const isAr = language === "ar";
  const [visible, setVisible] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const stored = readStoredConsent();
    if (!stored) {
      setVisible(true);
    } else {
      setAnalytics(stored.analytics);
      setMarketing(stored.marketing);
    }

    const handleOpenPrefs = () => {
      const current = readStoredConsent();
      if (current) {
        setAnalytics(current.analytics);
        setMarketing(current.marketing);
      }
      setPrefsOpen(true);
    };

    window.addEventListener(OPEN_COOKIE_PREFERENCES_EVENT, handleOpenPrefs);
    return () => window.removeEventListener(OPEN_COOKIE_PREFERENCES_EVENT, handleOpenPrefs);
  }, []);

  const applyConsent = (nextAnalytics: boolean, nextMarketing: boolean) => {
    const nextState: CookieConsentState = {
      essential: true,
      analytics: nextAnalytics,
      marketing: nextMarketing,
      updatedAt: Date.now(),
    };
    persistConsent(nextState);
    setAnalytics(nextAnalytics);
    setMarketing(nextMarketing);
    setVisible(false);
    setPrefsOpen(false);
  };

  if (!visible && !prefsOpen) return null;

  return (
    <>
      {/* Compact Solid Corner Cookie Card (mobile/tablet/desktop friendly) */}
      {visible && !prefsOpen && (
        <aside
          role="dialog"
          aria-live="polite"
          aria-label={isAr ? "تفضيلات ملفات الارتباط" : "Cookie preferences"}
          className="fixed bottom-[76px] xl:bottom-4 start-3 sm:start-4 z-[90] w-[calc(100%-1.5rem)] max-w-[340px] sm:max-w-[360px]"
        >
          <div className="relative rounded-2xl border border-gray-200 bg-white p-4 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.22)] dark:border-white/15 dark:bg-[#14121d]">
            <button
              type="button"
              onClick={() => applyConsent(false, false)}
              aria-label={isAr ? "إغلاق وقبول الضرورية فقط" : "Close and keep only necessary cookies"}
              className="absolute top-2.5 end-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <h2 className="pe-6 text-[13.5px] font-bold tracking-tight text-gray-900 dark:text-white">
              {isAr ? "تفضيلات ملفات الارتباط" : "We value your privacy"}
            </h2>
            <p className="mt-1 text-[11.5px] leading-[1.45] text-gray-600 dark:text-gray-300">
              {isAr
                ? "نستخدم ملفات الارتباط لتحسين تجربتك وقياس الأداء. يمكنك تعديل تفضيلاتك في أي وقت."
                : "We use cookies to improve your experience and measure performance. Update preferences any time."}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => applyConsent(true, true)}
                className="rounded-lg bg-[#18181b] px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-[#27272a] dark:bg-white dark:text-[#111827] dark:hover:bg-gray-200 cursor-pointer"
              >
                {isAr ? "قبول الكل" : "Accept all"}
              </button>
              <button
                type="button"
                onClick={() => applyConsent(false, false)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-[12px] font-semibold text-gray-900 transition hover:bg-gray-50 dark:border-white/20 dark:bg-[#1e1b2a] dark:text-white dark:hover:bg-[#272336] cursor-pointer"
              >
                {isAr ? "الضرورية فقط" : "Necessary"}
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-gray-600 dark:text-gray-400">
              <button
                type="button"
                onClick={() => setPrefsOpen(true)}
                className="underline underline-offset-4 transition hover:text-[#4F2396] dark:hover:text-violet-300 cursor-pointer"
              >
                {isAr ? "إدارة التفضيلات" : "Manage Preferences"}
              </button>
              <div className="flex items-center gap-1.5">
                <Link
                  href={localizePath("/policies#cookies-policy", language)}
                  className="underline underline-offset-4 transition hover:text-[#4F2396] dark:hover:text-violet-300"
                >
                  {isAr ? "ملفات الارتباط" : "Cookies"}
                </Link>
                <span aria-hidden="true">·</span>
                <Link
                  href={localizePath("/privacy-policy", language)}
                  className="underline underline-offset-4 transition hover:text-[#4F2396] dark:hover:text-violet-300"
                >
                  {isAr ? "الخصوصية" : "Privacy"}
                </Link>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Manage Preferences Modal */}
      {prefsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? "إدارة تفضيلات ملفات الارتباط" : "Manage Cookie Preferences"}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setPrefsOpen(false)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#12101a]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-gray-100 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-[#4F2396] dark:bg-violet-950/60 dark:text-violet-300">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    {isAr ? "إدارة تفضيلات ملفات الارتباط" : "Manage Cookie Preferences"}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {isAr ? "اختر أنواع الملفات التي ترغب بالسماح بها" : "Choose which cookies you allow on QafNest"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPrefsOpen(false)}
                aria-label={isAr ? "إغلاق" : "Close"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 py-5">
              {/* Essential */}
              <div className="flex items-start justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50/70 p-3.5 dark:border-white/10 dark:bg-white/5">
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {isAr ? "ملفات ضرورية (دائماً مفعّلة)" : "Strictly Necessary (Always active)"}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                    {isAr
                      ? "أساسية لتسجيل الدخول، حفظ اللغة والمظهر، وإتمام الحجوزات بأمان."
                      : "Required for sign-in, language & theme settings, security, and booking checkout."}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {isAr ? "مطلوب" : "Required"}
                </span>
              </div>

              {/* Analytics */}
              <label className="flex items-start justify-between gap-4 rounded-xl border border-gray-200/80 p-3.5 cursor-pointer dark:border-white/10">
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {isAr ? "التحليلات والأداء" : "Analytics & Performance"}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                    {isAr
                      ? "تساعدنا على فهم كيفية استخدام المنصة وتحسين سرعة وتجربة التصفح."
                      : "Helps us understand how visitors use QafNest so we can improve speed and search quality."}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#4F2396] cursor-pointer"
                />
              </label>

              {/* Marketing */}
              <label className="flex items-start justify-between gap-4 rounded-xl border border-gray-200/80 p-3.5 cursor-pointer dark:border-white/10">
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {isAr ? "التخصيص والتسويق" : "Personalisation & Marketing"}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                    {isAr
                      ? "تُستخدم لعرض عروض ووجهات سياحية مناسبة لاهتماماتك."
                      : "Used to tailor destination recommendations and measure campaign effectiveness."}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={marketing}
                  onChange={(e) => setMarketing(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#4F2396] cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-col-reverse gap-2 pt-3 border-t border-gray-100 dark:border-white/10 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => applyConsent(false, false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-800 transition hover:bg-gray-50 dark:border-white/20 dark:text-gray-200 dark:hover:bg-white/5 cursor-pointer"
              >
                {isAr ? "الضرورية فقط" : "Only necessary"}
              </button>
              <button
                type="button"
                onClick={() => applyConsent(analytics, marketing)}
                className="rounded-lg bg-[#4F2396] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#3f1c7a] cursor-pointer"
              >
                {isAr ? "حفظ التفضيلات" : "Save Preferences"}
              </button>
              <button
                type="button"
                onClick={() => applyConsent(true, true)}
                className="rounded-lg bg-[#18181b] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#27272a] dark:bg-white dark:text-[#111827] dark:hover:bg-gray-200 cursor-pointer"
              >
                {isAr ? "قبول الكل" : "Accept all"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
