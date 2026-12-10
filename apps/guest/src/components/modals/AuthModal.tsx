"use client";

import { X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useApp } from "@/context/AppContext";

import GuestPhoneInputStep from "./auth/GuestPhoneInputStep";
import GuestOtpVerifyStep from "./auth/GuestOtpVerifyStep";
import GuestProfileDetailsStep from "./auth/GuestProfileDetailsStep";
import GuestEmailAuthStep from "./auth/GuestEmailAuthStep";
import { useGuestAuthFlow, OTP_LENGTH } from "./auth/useGuestAuthFlow";

export default function AuthModal() {
  const { authModalOpen, closeAuthModal, refreshProfile } = useAuth();
  const { language } = useApp();

  const {
    authMethod,
    setAuthMethod,
    phoneStep,
    setPhoneStep,
    phone,
    setPhone,
    sentPhoneDisplay,
    firstName,
    setFirstName,
    lastName,
    setLastName,
    contactEmail,
    setContactEmail,
    sentChannel,
    recaptchaContainerRef,
    turnstileContainerRef,
    confirmationResultRef,
    otp,
    otpInputRefs,
    timer,
    email,
    setEmail,
    loading,
    errorMsg,
    setErrorMsg,
    successMsg,
    handleSendOtp,
    handleOtpChange,
    handleOtpKeyDown,
    handleVerifyOtp,
    handleSavePhoneProfile,
    handleResendOtp,
    handleEmailSubmit,
    handleGoogleSignIn,
    handleAppleSignIn,
  } = useGuestAuthFlow({
    authModalOpen,
    closeAuthModal,
    refreshProfile,
  });

  if (!authModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm transition-opacity duration-300"
      onClick={closeAuthModal}
    >
      <div
        dir={language === "ar" ? "rtl" : "ltr"}
        className="w-full max-w-[460px] rounded-3xl p-6 sm:p-8 relative shadow-2xl bg-white dark:bg-[#0E0E1A] border border-gray-100 dark:border-white/10 max-h-[92vh] overflow-y-auto text-slate-900 dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button top corner */}
        <button
          onClick={closeAuthModal}
          className="absolute top-5 end-5 h-8 w-8 rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer shrink-0 z-10"
          aria-label={language === "ar" ? "إغلاق النافذة" : "Close modal"}
        >
          <X className="w-4 h-4" />
        </button>

        {/* Sign in with Google */}
        {phoneStep === "phone_input" && (
          <div className="mb-5 mt-9 space-y-3.5">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-gray-200 dark:border-white/15 bg-white dark:bg-white/[0.04] px-4 py-3 text-sm font-semibold text-slate-800 dark:text-white shadow-xs transition hover:bg-gray-50 dark:hover:bg-white/[0.08] disabled:opacity-60 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
              </svg>
              <span>{language === "ar" ? "المتابعة عبر Google" : "Continue with Google"}</span>
            </button>
            <button
              type="button"
              onClick={handleAppleSignIn}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-900 dark:border-white/20 bg-slate-950 dark:bg-white px-4 py-3 text-sm font-semibold text-white dark:text-slate-950 shadow-xs transition hover:bg-slate-800 dark:hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
                <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
              </svg>
              <span>{language === "ar" ? "المتابعة عبر Apple" : "Continue with Apple"}</span>
            </button>
            <div className="flex items-center gap-3 text-[11px] font-medium text-gray-400">
              <span className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
              <span>{language === "ar" ? "أو المتابعة عبر" : "or continue with"}</span>
              <span className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
            </div>
          </div>
        )}

        {/* PHONE NUMBER AUTH FLOW */}
        {authMethod === "phone" && (
          <div>
            {phoneStep === "phone_input" && (
              <GuestPhoneInputStep
                phone={phone}
                setPhone={setPhone}
                recaptchaContainerRef={recaptchaContainerRef}
                turnstileContainerRef={turnstileContainerRef}
                errorMsg={errorMsg}
                loading={loading}
                onSubmit={handleSendOtp}
                onSwitchToEmail={() => {
                  setAuthMethod("email");
                  setPhoneStep("phone_input");
                  setErrorMsg(null);
                }}
                language={language}
              />
            )}

            {phoneStep === "otp_verify" && (
              <GuestOtpVerifyStep
                otp={otp}
                otpInputRefs={otpInputRefs}
                handleOtpChange={handleOtpChange}
                handleOtpKeyDown={handleOtpKeyDown}
                loading={loading}
                onSubmit={handleVerifyOtp}
                timer={timer}
                handleResendOtp={handleResendOtp}
                sentPhoneDisplay={sentPhoneDisplay}
                phone={phone}
                sentChannel={sentChannel}
                onChangeNumber={() => {
                  confirmationResultRef.current = null;
                  setErrorMsg(null);
                  setPhoneStep("phone_input");
                }}
                errorMsg={errorMsg}
                successMsg={successMsg}
                language={language}
                otpLength={OTP_LENGTH}
              />
            )}

            {phoneStep === "profile_details" && (
              <GuestProfileDetailsStep
                firstName={firstName}
                setFirstName={setFirstName}
                lastName={lastName}
                setLastName={setLastName}
                contactEmail={contactEmail}
                setContactEmail={setContactEmail}
                errorMsg={errorMsg}
                successMsg={successMsg}
                loading={loading}
                onSubmit={handleSavePhoneProfile}
                language={language}
              />
            )}
          </div>
        )}

        {/* PASSWORDLESS EMAIL AUTH FLOW */}
        {authMethod === "email" && (
          <div>
            {phoneStep === "phone_input" && (
              <GuestEmailAuthStep
                email={email}
                setEmail={setEmail}
                onSwitchToPhone={() => {
                  setAuthMethod("phone");
                  setPhoneStep("phone_input");
                  setErrorMsg(null);
                }}
                errorMsg={errorMsg}
                successMsg={successMsg}
                loading={loading}
                onSubmit={handleEmailSubmit}
                language={language}
                turnstileContainerRef={turnstileContainerRef}
              />
            )}

            {phoneStep === "otp_verify" && (
              <GuestOtpVerifyStep
                otp={otp}
                otpInputRefs={otpInputRefs}
                handleOtpChange={handleOtpChange}
                handleOtpKeyDown={handleOtpKeyDown}
                loading={loading}
                onSubmit={handleVerifyOtp}
                timer={timer}
                handleResendOtp={handleResendOtp}
                sentPhoneDisplay={sentPhoneDisplay}
                phone={phone}
                sentChannel={sentChannel}
                onChangeNumber={() => {
                  setErrorMsg(null);
                  setPhoneStep("phone_input");
                }}
                errorMsg={errorMsg}
                successMsg={successMsg}
                language={language}
                otpLength={OTP_LENGTH}
              />
            )}

            {phoneStep === "profile_details" && (
              <GuestProfileDetailsStep
                firstName={firstName}
                setFirstName={setFirstName}
                lastName={lastName}
                setLastName={setLastName}
                contactEmail={contactEmail || email}
                setContactEmail={setContactEmail}
                errorMsg={errorMsg}
                successMsg={successMsg}
                loading={loading}
                onSubmit={handleSavePhoneProfile}
                language={language}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
