"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { ECOSYSTEM_URLS } from "@qafnest/shared";

const CONSENT_STORAGE_KEY = "qafnest_host_cookie_consent_v1";
const CONSENT_COOKIE_NAME = "qafnest_cookie_consent";
export const OPEN_HOST_COOKIE_PREFERENCES_EVENT = "qafnest:open-host-cookie-preferences";

interface CookieConsentState {
  essential: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: number;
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
  } catch {}
  return null;
}

function persistConsent(state: CookieConsentState) {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(state));
  } catch {}
  try {
    const summary = state.analytics && state.marketing ? "all" : state.analytics ? "analytics" : "necessary";
    document.cookie = `${CONSENT_COOKIE_NAME}=${summary}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {}
}

export default function HostCookieConsentBanner({ lang = "ar" }: { lang?: "ar" | "en" }) {
  const isAr = lang === "ar";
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

    const handleOpen = () => {
      const current = readStoredConsent();
      if (current) {
        setAnalytics(current.analytics);
        setMarketing(current.marketing);
      }
      setPrefsOpen(true);
    };

    window.addEventListener(OPEN_HOST_COOKIE_PREFERENCES_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_HOST_COOKIE_PREFERENCES_EVENT, handleOpen);
  }, []);

  const applyConsent = (nextAnalytics: boolean, nextMarketing: boolean) => {
    persistConsent({
      essential: true,
      analytics: nextAnalytics,
      marketing: nextMarketing,
      updatedAt: Date.now(),
    });
    setAnalytics(nextAnalytics);
    setMarketing(nextMarketing);
    setVisible(false);
    setPrefsOpen(false);
  };

  if (!visible && !prefsOpen) return null;

  const guestBase = ECOSYSTEM_URLS.guest.replace(/\/+$/, "");

  return (
    <>
      {visible && !prefsOpen && (
        <aside
          role="dialog"
          aria-live="polite"
          aria-label={isAr ? "تفضيلات ملفات الارتباط" : "Cookie preferences"}
          className="fixed inset-x-0 bottom-0 z-[90] p-3 sm:p-4 pointer-events-none"
        >
          <div className="pointer-events-auto relative mx-auto max-w-[1360px] rounded-2xl border border-slate-200/90 bg-white/98 px-5 py-5 shadow-[0_-10px_40px_-10px_rgba(15,23,42,0.18)] backdrop-blur-md dark:border-slate-700/80 dark:bg-[#12101a]/98 sm:px-7 sm:py-6">
            <button
              type="button"
              onClick={() => applyConsent(false, false)}
              aria-label={isAr ? "إغلاق وقبول الضرورية فقط" : "Close and keep only necessary cookies"}
              className="absolute top-3.5 end-3.5 inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-10 pe-6 lg:pe-8">
              <div className="max-w-3xl space-y-2">
                <h2 className="text-[16px] sm:text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
                  {isAr ? "ساعدنا في تحسين تجربتك" : "Help us improve your experience"}
                </h2>
                <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {isAr
                    ? "نستخدم ملفات تعريف الارتباط والتقنيات المشابهة لتشغيل بوابة المضيفين وقياس الأداء وتقديم تجربة استخدام مثالية. بعض الملفات ضرورية لعمل الموقع ولا يمكن تعطيلها. يمكنك تحديث تفضيلاتك في أي وقت."
                    : "We use cookies and other technologies to operate QafNest Business, measure performance and provide an optimised experience. Some cookies are required for the site to function and cannot be turned off. You can update your preferences any time."}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-0.5 text-[12.5px] font-medium text-slate-800 dark:text-slate-200">
                  <a
                    href={`${guestBase}/${lang}/policies#cookies-policy`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 transition hover:text-[#4F2396] dark:hover:text-purple-300"
                  >
                    {isAr ? "سياسة ملفات الارتباط" : "Cookie Policy"}
                  </a>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    |
                  </span>
                  <a
                    href={`${guestBase}/${lang}/privacy-policy`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 transition hover:text-[#4F2396] dark:hover:text-purple-300"
                  >
                    {isAr ? "سياسة الخصوصية" : "Privacy Policy"}
                  </a>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row lg:flex-col lg:min-w-[220px] shrink-0">
                <button
                  type="button"
                  onClick={() => applyConsent(true, true)}
                  className="w-full rounded-lg bg-[#18181b] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#27272a] dark:bg-white dark:text-[#111827] dark:hover:bg-slate-200 cursor-pointer"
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
                  className="w-full rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-[13px] font-semibold text-slate-900 transition hover:border-slate-900 hover:bg-slate-50 dark:border-white/20 dark:bg-transparent dark:text-white dark:hover:border-white/40 dark:hover:bg-white/5 cursor-pointer"
                >
                  {isAr ? "إدارة التفضيلات" : "Manage Preferences"}
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {prefsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? "إدارة تفضيلات ملفات الارتباط" : "Manage Cookie Preferences"}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setPrefsOpen(false)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#12101a]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-[#4F2396] dark:bg-purple-950/60 dark:text-purple-300">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {isAr ? "إدارة تفضيلات ملفات الارتباط" : "Manage Cookie Preferences"}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isAr ? "اختر أنواع الملفات التي ترغب بالسماح بها" : "Choose which cookies you allow on QafNest Business"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPrefsOpen(false)}
                aria-label={isAr ? "إغلاق" : "Close"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 py-5">
              <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-white/5">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {isAr ? "ملفات ضرورية (دائماً مفعّلة)" : "Strictly Necessary (Always active)"}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {isAr
                      ? "أساسية لتسجيل الدخول، حفظ اللغة والمظهر، وإدارة عقاراتك وحجوزاتك بأمان."
                      : "Required for host sign-in, language & theme settings, security, and listing management."}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {isAr ? "مطلوب" : "Required"}
                </span>
              </div>

              <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/80 p-3.5 cursor-pointer dark:border-slate-800">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {isAr ? "التحليلات والأداء" : "Analytics & Performance"}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {isAr
                      ? "تساعدنا على تحسين أداء بوابة المضيفين وسرعة لوحة التحكم."
                      : "Helps us improve QafNest Business dashboard speed and reliability."}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#4F2396] cursor-pointer"
                />
              </label>

              <label className="flex items-start justify-between gap-4 rounded-xl border border-slate-200/80 p-3.5 cursor-pointer dark:border-slate-800">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {isAr ? "التخصيص والتسويق" : "Personalisation & Marketing"}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {isAr
                      ? "تُستخدم لعرض نصائح تسويقية وفرص موسمية مناسبة لعقاراتك."
                      : "Used to share relevant host promotions and seasonal demand insights."}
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

            <div className="flex flex-col-reverse gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => applyConsent(false, false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-white/20 dark:text-slate-200 dark:hover:bg-white/5 cursor-pointer"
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
                className="rounded-lg bg-[#18181b] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#27272a] dark:bg-white dark:text-[#111827] dark:hover:bg-slate-200 cursor-pointer"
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
