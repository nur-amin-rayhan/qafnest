"use client";

import React from "react";
import dynamic from "next/dynamic";
import { AppProvider, type Language } from "@/context/AppContext";
import { AuthProvider } from "@/context/AuthContext";
import FloatingWhatsAppButton from "@/components/common/FloatingWhatsAppButton";
import GuestMobileBottomBar from "@/components/common/GuestMobileBottomBar";
import GuestIdentityGateModal from "@/components/modals/GuestIdentityGateModal";

const CookieConsentBanner = dynamic(
  () => import("@/components/common/CookieConsentBanner"),
  { ssr: false }
);

export default function ClientProviders({
  children,
  initialLang = "ar",
  initialTheme = "dark",
}: {
  children: React.ReactNode;
  initialLang?: Language;
  initialTheme?: "light" | "dark";
}) {
  return (
    <AuthProvider>
      <AppProvider initialLang={initialLang} initialTheme={initialTheme}>
        {children}
        <GuestMobileBottomBar />
        <GuestIdentityGateModal />
        <FloatingWhatsAppButton />
        <CookieConsentBanner />
      </AppProvider>
    </AuthProvider>
  );
}
