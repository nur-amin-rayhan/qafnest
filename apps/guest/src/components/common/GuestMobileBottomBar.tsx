"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Search,
  CalendarCheck2,
  User,
  Menu,
  X,
  Moon,
  Sun,
  Globe,
  PlusCircle,
  Heart,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { localizePath, stripLocaleFromPathname } from "@/lib/localization/localeHelper";
import { ECOSYSTEM_URLS } from "@qafnest/shared";

export default function GuestMobileBottomBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { language, toggleLanguage, isDarkTheme, toggleTheme, wishlist } = useApp();
  const { user, openAuthModal, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const cleanPath = stripLocaleFromPathname(pathname || "/");

  // Hide on property detail / reservation checkout where PropertyMobileFooter is shown
  const isPropertyFlow = /^\/property\/[^/]+/.test(cleanPath);
  if (isPropertyFlow) {
    return null;
  }

  const label = (en: string, ar: string) => (language === "ar" ? ar : en);

  const tabs: Array<{
    key: string;
    label: string;
    icon: LucideIcon;
    href?: string;
    isActive: boolean;
    count?: number;
    onClick?: () => void;
  }> = [
    {
      key: "home",
      label: label("Home", "الرئيسية"),
      icon: Home,
      href: localizePath("/", language),
      isActive: cleanPath === "/",
    },
    {
      key: "explore",
      label: label("Explore", "استكشف"),
      icon: Search,
      href: localizePath("/search", language),
      isActive: cleanPath.startsWith("/search"),
    },
    {
      key: "bookings",
      label: label("Bookings", "حجوزاتي"),
      icon: CalendarCheck2,
      href: localizePath("/my-bookings", language),
      isActive: cleanPath.startsWith("/my-bookings"),
    },
    {
      key: "account",
      label: label("Account", "حسابي"),
      icon: User,
      isActive: cleanPath.startsWith("/account"),
      count: wishlist.length,
      onClick: () => {
        if (user) {
          router.push(localizePath("/account", language));
        } else {
          openAuthModal("signin");
        }
      },
    },
    {
      key: "menu",
      label: label("Menu", "القائمة"),
      icon: menuOpen ? X : Menu,
      isActive: menuOpen,
      onClick: () => setMenuOpen((prev) => !prev),
    },
  ];

  const quickLinks = [
    { label: label("Saved Stays", "المفضلة"), href: localizePath("/account?tab=saved", language), icon: Heart },
    { label: label("About QafNest", "عن قاف نست"), href: localizePath("/about", language) },
    { label: label("FAQ & Help", "الأسئلة الشائعة"), href: localizePath("/faq", language) },
    { label: label("Policies", "السياسات"), href: localizePath("/policies", language) },
  ];

  return (
    <>
      {menuOpen && (
        <div
          className="xl:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-xs"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        >
          <div
            dir={language === "ar" ? "rtl" : "ltr"}
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] inset-x-3 sm:inset-x-auto sm:end-6 sm:w-80 rounded-2xl bg-white dark:bg-[#0E0D16] border border-slate-200/90 dark:border-slate-800 shadow-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {label("Quick Menu", "القائمة السريعة")}
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                aria-label={label("Close menu", "إغلاق القائمة")}
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  toggleLanguage();
                  setMenuOpen(false);
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-white/5 px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#4F2396] transition cursor-pointer"
              >
                <Globe size={15} className="text-[#4F2396] dark:text-purple-300" />
                <span>{language === "ar" ? "English" : "العربية"}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-white/5 px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#4F2396] transition cursor-pointer"
              >
                {isDarkTheme ? (
                  <Sun size={15} className="text-amber-400" />
                ) : (
                  <Moon size={15} className="text-[#4F2396]" />
                )}
                <span>{isDarkTheme ? label("Light", "فاتح") : label("Dark", "داكن")}</span>
              </button>
            </div>

            <div className="space-y-1">
              {quickLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-purple-50 dark:hover:bg-purple-950/50 hover:text-[#4F2396] dark:hover:text-purple-300 transition"
                >
                  <span>{item.label}</span>
                  {item.icon && <item.icon size={14} className="text-purple-500" />}
                </Link>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <a
                href={`${ECOSYSTEM_URLS.host}/?lang=${language}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4F2396] hover:bg-[#3D1A78] px-3 py-2.5 text-xs font-bold text-white transition"
              >
                <PlusCircle size={14} />
                <span>{label("List Property", "أضف عقارك")}</span>
              </a>
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    setMenuOpen(false);
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 dark:border-rose-900/60 px-3 py-2.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                >
                  <LogOut size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <nav
        dir={language === "ar" ? "rtl" : "ltr"}
        className="xl:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#0c0d1b]/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800/80 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)] transition-colors"
        aria-label={label("Mobile & Tablet Navigation", "التنقل عبر الجوال والتابلت")}
      >
        <div className="flex items-center justify-center gap-1 sm:gap-3 h-16 max-w-md sm:max-w-xl mx-auto px-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const content = (
              <>
                <div className="relative flex items-center justify-center">
                  <div
                    className={`flex items-center justify-center w-10 h-7 rounded-xl transition-colors ${
                      tab.isActive
                        ? "bg-purple-50 dark:bg-purple-950/60 text-[#4F2396] dark:text-purple-300 shadow-2xs"
                        : "text-slate-400 dark:text-slate-500"
                    }`}
                  >
                    <Icon
                      size={20}
                      className={
                        tab.isActive
                          ? "text-[#4F2396] dark:text-purple-300 stroke-[2.4]"
                          : "text-slate-400 dark:text-slate-500"
                      }
                    />
                  </div>
                  {typeof tab.count === "number" && tab.count > 0 && (
                    <span
                      className={`absolute -top-1 -end-2 rounded-full px-1.5 py-0.2 text-[9px] font-black leading-tight border ${
                        tab.isActive
                          ? "bg-[#4F2396] text-white border-white dark:border-slate-900"
                          : "bg-purple-100 dark:bg-purple-900/60 text-[#4F2396] dark:text-purple-200 border-purple-200 dark:border-purple-800"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </div>
                <span
                  className={`mt-0.5 text-[11px] sm:text-xs leading-none ${
                    tab.isActive
                      ? "font-black text-[#4F2396] dark:text-purple-300"
                      : "font-semibold text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {tab.label}
                </span>
              </>
            );

            const className = `flex flex-col items-center justify-center flex-1 h-full py-1 transition active:scale-95 cursor-pointer ${
              tab.isActive
                ? "text-[#4F2396] dark:text-purple-300"
                : "text-slate-500 dark:text-slate-400 hover:text-[#4F2396] dark:hover:text-purple-300"
            }`;

            if (tab.href) {
              return (
                <Link
                  key={tab.key}
                  href={tab.href}
                  onClick={() => setMenuOpen(false)}
                  className={className}
                >
                  {content}
                </Link>
              );
            }

            return (
              <button
                key={tab.key}
                type="button"
                onClick={tab.onClick}
                className={className}
              >
                {content}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
