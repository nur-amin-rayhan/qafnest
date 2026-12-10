"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Phone, Mail, Globe, Home, Sun, Moon } from "lucide-react";
import { useHostAuth } from "@/context/HostAuthContext";
import HostPhoneInputStep from "./HostPhoneInputStep";
import HostOtpVerifyStep from "./HostOtpVerifyStep";
import HostProfileDetailsStep from "./HostProfileDetailsStep";
import HostEmailAuthStep from "./HostEmailAuthStep";
import { useHostAuthFlow, withLang } from "./useHostAuthFlow";
import { localizeHostPath } from "@/lib/hostLocale";

interface HostLoginFormProps {
  initialLang?: "ar" | "en";
  initialReturnUrl?: string;
  initialAuthMode?: "signin" | "signup";
}

export default function HostLoginForm({
  initialLang = "ar",
  initialReturnUrl,
  initialAuthMode = "signin",
}: HostLoginFormProps) {
  const router = useRouter();
  const { user, loading: authLoading, lang: contextLang, setLang, theme, toggleTheme } = useHostAuth();

  const effectiveLang = contextLang || initialLang;
  const t = (en: string, ar: string) => (effectiveLang === "ar" ? ar : en);
  const returnUrl = withLang(initialReturnUrl || "/app", effectiveLang);

  // If already authenticated, redirect
  useEffect(() => {
    if (!authLoading && user) {
      router.replace(returnUrl);
    }
  }, [user, authLoading, router, returnUrl]);

  // Switch Language handler (navigates to /ar/login or /en/login)
  const handleLanguageToggle = () => {
    const nextLang = effectiveLang === "ar" ? "en" : "ar";
    setLang(nextLang);
  };

  const {
    authMode,
    toggleAuthMode,
    activeTab,
    setActiveTab,
    phoneStep,
    setPhoneStep,
    otpChannel,
    setOtpChannel,
    phone,
    setPhone,
    sentPhoneDisplay,
    otp,
    otpTimer,
    firstName,
    setFirstName,
    lastName,
    setLastName,
    contactEmail,
    setContactEmail,
    isEmailSignIn,
    setIsEmailSignIn,
    email,
    setEmail,
    password,
    setPassword,
    hostBusinessName,
    setHostBusinessName,
    loading,
    errorMsg,
    setErrorMsg,
    successMsg,
    recaptchaContainerRef,
    otpInputRefs,
    handleSendPhoneOtp,
    handleOtpChange,
    handleOtpKeyDown,
    handleVerifyOtp,
    handleSaveHostProfile,
    handleEmailAuth,
    handleGoogleSignIn,
    handleAppleSignIn,
    finishAuth,
  } = useHostAuthFlow({
    effectiveLang,
    returnUrl,
    initialAuthMode,
  });

  return (
    <div
      dir={effectiveLang === "ar" ? "rtl" : "ltr"}
      className="min-h-screen bg-slate-50/70 dark:bg-[#0b0c16] text-slate-900 dark:text-slate-100 flex flex-col justify-center items-center px-4 py-8 sm:py-12 transition-colors duration-200"
    >
      {/* Top Header Bar */}
      <div className="w-full max-w-[440px] flex items-center justify-between mb-5 px-1">
        <Link href={localizeHostPath("/", effectiveLang)} className="inline-flex items-center gap-1.5 select-none group">
          <span dir="ltr" className="text-[24px] sm:text-[26px] font-black tracking-[-0.05em] text-[#4F2396] dark:text-white">
            Qaf<span className="text-[#7c3aed] dark:text-violet-300">Nest</span>
            <span className="text-[#FF9750]">.</span>
          </span>
          <span className="rounded-md bg-violet-100/80 dark:bg-purple-950/60 px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase text-[#4F2396] dark:text-purple-300">
            {t("BUSINESS", "أعمال")}
          </span>
        </Link>

        {/* Controls: Theme Toggle, Language Switcher, Back Home */}
        <div className="flex items-center gap-2">
          {toggleTheme && (
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              title={theme === "dark" ? t("Switch to Light Mode", "التحويل للوضع النهاري") : t("Switch to Dark Mode", "التحويل للوضع الليلي")}
              aria-label={theme === "dark" ? t("Switch to Light Mode", "التحويل للوضع النهاري") : t("Switch to Dark Mode", "التحويل للوضع الليلي")}
            >
              {theme === "dark" ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} />}
            </button>
          )}

          <button
            type="button"
            onClick={handleLanguageToggle}
            className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium leading-none text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            title={effectiveLang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
          >
            <Globe size={14} className="text-slate-500 dark:text-slate-400 shrink-0" />
            <span className="leading-none">{effectiveLang === "ar" ? "English" : "العربية"}</span>
          </button>

          <Link
            href={localizeHostPath("/", effectiveLang)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            title={t("Back to home", "العودة للرئيسية")}
            aria-label={t("Back to home", "العودة للرئيسية")}
          >
            <Home size={14} />
          </Link>
        </div>
      </div>

      {/* Main Login Card */}
      <div className="relative w-full max-w-[450px] rounded-2xl bg-white dark:bg-[#12101a] p-7 sm:p-9 shadow-xs border border-slate-200/90 dark:border-slate-800 text-slate-900 dark:text-slate-100 transition-colors">
        {/* Card Title (Centered) */}
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-center mb-6">
          {phoneStep === "profile_details"
            ? t("Complete your profile", "استكمال ملف المضيف")
            : phoneStep === "otp_verify"
            ? t("Verify your phone number", "التحقق من رقم الجوال")
            : authMode === "signup"
            ? t("Register as Host Partner", "تسجيل شريك مضيف جديد")
            : t("Host Partner Sign In", "تسجيل دخول المضيفين")}
        </h1>
        {phoneStep === "otp_verify" && (
          <p className="-mt-4 mb-6 text-center text-xs text-slate-500 dark:text-slate-400 font-normal">{sentPhoneDisplay}</p>
        )}

        {/* Alerts */}
        {errorMsg && (
          <div role="alert" className="mb-5 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/40 p-3.5 text-xs font-medium leading-relaxed text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div role="status" className="mb-5 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/40 p-3.5 text-xs font-medium leading-relaxed text-emerald-800 dark:text-emerald-300">
            {successMsg}
          </div>
        )}

        {/* Sign in with Google */}
        {phoneStep === "phone_input" && (
          <div className="mb-5 space-y-4">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a1628] px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-2xs transition hover:bg-slate-50 dark:hover:bg-[#231d36] disabled:opacity-60 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
              </svg>
              <span>{t("Continue with Google", "المتابعة عبر Google")}</span>
            </button>
            <button
              type="button"
              onClick={handleAppleSignIn}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-900 dark:border-slate-200 bg-slate-950 dark:bg-white px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 shadow-2xs transition hover:bg-slate-800 dark:hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
                <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
              </svg>
              <span>{t("Continue with Apple", "المتابعة عبر Apple")}</span>
            </button>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-400">
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span>{t("or continue with", "أو المتابعة عبر")}</span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        )}

        {/* Tab Switcher: Phone vs Email */}
        {phoneStep === "phone_input" && (
          <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 p-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={() => {
                setActiveTab("phone");
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 transition cursor-pointer ${
                activeTab === "phone"
                  ? "bg-white dark:bg-[#1f1a30] text-slate-900 dark:text-white font-semibold shadow-2xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Phone size={13} />
              <span>{t("Mobile OTP", "رقم الجوال")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("email");
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 transition cursor-pointer ${
                activeTab === "email"
                  ? "bg-white dark:bg-[#1f1a30] text-slate-900 dark:text-white font-semibold shadow-2xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Mail size={13} />
              <span>{t("Email & Password", "البريد الإلكتروني")}</span>
            </button>
          </div>
        )}

        {/* TAB 1: PHONE LOGIN */}
        {activeTab === "phone" && (
          <div>
            {phoneStep === "phone_input" && (
              <HostPhoneInputStep
                phone={phone}
                setPhone={setPhone}
                otpChannel={otpChannel}
                setOtpChannel={setOtpChannel}
                recaptchaContainerRef={recaptchaContainerRef}
                loading={loading}
                onSubmit={handleSendPhoneOtp}
                t={t}
                effectiveLang={effectiveLang}
                authMode={authMode}
                onToggleAuthMode={toggleAuthMode}
              />
            )}

            {phoneStep === "otp_verify" && (
              <HostOtpVerifyStep
                otp={otp}
                otpInputRefs={otpInputRefs}
                handleOtpChange={handleOtpChange}
                handleOtpKeyDown={handleOtpKeyDown}
                loading={loading}
                onSubmit={handleVerifyOtp}
                otpTimer={otpTimer}
                onResendOtp={handleSendPhoneOtp}
                onChangeNumber={() => setPhoneStep("phone_input")}
                t={t}
                authMode={authMode}
              />
            )}

            {phoneStep === "profile_details" && (
              <HostProfileDetailsStep
                firstName={firstName}
                setFirstName={setFirstName}
                lastName={lastName}
                setLastName={setLastName}
                contactEmail={contactEmail}
                setContactEmail={setContactEmail}
                loading={loading}
                onSubmit={handleSaveHostProfile}
                onSkip={() => finishAuth()}
                t={t}
                effectiveLang={effectiveLang}
              />
            )}
          </div>
        )}

        {/* TAB 2: EMAIL LOGIN */}
        {activeTab === "email" && phoneStep === "phone_input" && (
          <HostEmailAuthStep
            isEmailSignIn={isEmailSignIn}
            setIsEmailSignIn={setIsEmailSignIn}
            hostBusinessName={hostBusinessName}
            setHostBusinessName={setHostBusinessName}
            email={email}
            setEmail={setEmail}
            password={password}
            setPassword={setPassword}
            loading={loading}
            onSubmit={handleEmailAuth}
            t={t}
          />
        )}
      </div>
    </div>
  );
}
