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
      {/* Bottom Cookie Consent Banner (Airbnb-inspired minimal layout) */}
      {visible && !prefsOpen && (
        <aside
          role="dialog"
          aria-live="polite"
          aria-label={isAr ? "تفضيلات ملفات الارتباط" : "Cookie preferences"}
          className="fixed inset-x-0 bottom-0 z-[90] p-3 sm:p-4 pointer-events-none"
        >
          <div className="pointer-events-auto relative mx-auto max-w-[1360px] rounded-2xl border border-gray-200/90 bg-white/98 px-5 py-5 shadow-[0_-10px_40px_-10px_rgba(15,23,42,0.18)] backdrop-blur-md dark:border-white/15 dark:bg-[#12101a]/98 sm:px-7 sm:py-6">
            {/* Corner Close Button */}
            <button
              type="button"
              onClick={() => applyConsent(false, false)}
              aria-label={isAr ? "إغلاق وقبول الضرورية فقط" : "Close and keep only necessary cookies"}
              className="absolute top-3.5 end-3.5 inline-flex h-7 w-7 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-10 pe-6 lg:pe-8">
              {/* Left: Title, Description, Policy Links */}
              <div className="max-w-3xl space-y-2">
                <h2 className="text-[16px] sm:text-[17px] font-bold tracking-tight text-gray-900 dark:text-white">
                  {isAr ? "ساعدنا في تحسين تجربتك" : "Help us improve your experience"}
                </h2>
                <p className="text-[13px] leading-relaxed text-gray-600 dark:text-gray-300">
                  {isAr
                    ? "نستخدم ملفات تعريف الارتباط والتقنيات المشابهة لتخصيص المحتوى وقياس الأداء وتقديم تجربة استخدام مثالية. بعض الملفات ضرورية لعمل الموقع ولا يمكن تعطيلها. بموافقتك، فإنك توافق على سياسة ملفات الارتباط الخاصة بقاف نست. يمكنك تحديث تفضيلاتك في أي وقت."
                    : "We use cookies and other technologies to personalise content, measure analytics and provide an optimised experience. Some cookies are required for the site to function and cannot be turned off. By accepting, you agree to the QafNest Cookie Policy. You can update your preferences any time."}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-0.5 text-[12.5px] font-medium text-gray-800 dark:text-gray-200">
                  <Link
                    href={localizePath("/policies#cookies-policy", language)}
                    className="underline underline-offset-4 transition hover:text-[#4F2396] dark:hover:text-violet-300"
                  >
                    {isAr ? "سياسة ملفات الارتباط" : "Cookie Policy"}
                  </Link>
                  <span aria-hidden="true" className="text-gray-300 dark:text-white/25">
                    |
                  </span>
                  <Link
                    href={localizePath("/privacy-policy", language)}
                    className="underline underline-offset-4 transition hover:text-[#4F2396] dark:hover:text-violet-300"
                  >
                    {isAr ? "سياسة الخصوصية" : "Privacy Policy"}
                  </Link>
                </div>
              </div>

              {/* Right: 3 Stacked Action Buttons */}
              <div className="flex flex-col gap-2 sm:flex-row lg:flex-col lg:min-w-[220px] shrink-0">
                <button
                  type="button"
                  onClick={() => applyConsent(true, true)}
                  className="w-full rounded-lg bg-[#18181b] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#27272a] dark:bg-white dark:text-[#111827] dark:hover:bg-gray-200 cursor-pointer"
                >
                  {isAr ? "قبول الكل" : "Accept all"}
                </button>
                <button
                  type="button"
                  onClick={() => applyConsent(false, false)}
                  className="w-full rounded-lg bg-[#18181b] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#27272a] dark:bg-white/15 dark:text-white dark:hover:bg-white/25 cursor-pointer"
                >
                  {isAr ? "الضرورية فقط" : "Only necessary"}
                </button>
                <button
                  type="button"
                  onClick={() => setPrefsOpen(true)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-[13px] font-semibold text-gray-900 transition hover:border-gray-900 hover:bg-gray-50 dark:border-white/20 dark:bg-transparent dark:text-white dark:hover:border-white/40 dark:hover:bg-white/5 cursor-pointer"
                >
                  {isAr ? "إدارة التفضيلات" : "Manage Preferences"}
                </button>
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
