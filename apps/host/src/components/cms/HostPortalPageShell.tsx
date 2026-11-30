"use client";

import React, { useEffect, useState } from "react";
import { useHostAuth } from "@/context/HostAuthContext";
import { HostNavbar } from "@/components/landing/HostNavbar";
import { HostFooter } from "@/components/landing/HostFooter";

export function HostPortalPageShell({ children }: { children: React.ReactNode }) {
  const { user, profile, signOut, openHostAuthModal, lang, setLang, t, theme, toggleTheme } =
    useHostAuth();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="min-h-screen flex flex-col bg-[#FAFAFC] dark:bg-[#0b0c16] text-slate-900 dark:text-slate-100 font-body transition-colors selection:bg-[#4F2396]/20"
    >
      <HostNavbar
        lang={lang}
        setLang={setLang}
        mobileMenu={mobileMenu}
        setMobileMenu={setMobileMenu}
        mounted={mounted}
        user={user}
        profile={profile}
        signOut={signOut}
        openHostAuthModal={openHostAuthModal}
        t={t}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      <main className="flex-1">{children}</main>

      <HostFooter t={t} />
    </div>
  );
}
