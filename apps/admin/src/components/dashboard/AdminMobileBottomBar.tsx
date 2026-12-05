"use client";

import React from "react";
import {
  Building2,
  Calendar,
  LayoutDashboard,
  Menu,
  WalletCards,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import type { NavTab } from "./types";

interface AdminMobileBottomBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenMenu: () => void;
  mobileMenuOpen?: boolean;
  dir?: "rtl" | "ltr";
  t?: (en: string, ar: string) => string;
  pendingVerification?: number;
  bookingsCount?: number;
  pendingPayoutsCount?: number;
  overduePayoutsCount?: number;
}

const SECONDARY_MENU_TABS = new Set<NavTab>([
  "helpline-booking",
  "promotions-and-coupons",
  "loyalty-and-rewards",
  "user-management",
  "guest-reviews",
  "settings",
]);

export function AdminMobileBottomBar({
  activeTab,
  onSelectTab,
  onOpenMenu,
  mobileMenuOpen = false,
  dir: dirProp,
  t: tProp,
  pendingVerification = 0,
  bookingsCount: _bookingsCount = 0,
  pendingPayoutsCount = 0,
  overduePayoutsCount = 0,
}: AdminMobileBottomBarProps) {
  const auth = useAdminAuth();
  const dir = dirProp ?? auth.dir;
  const t = tProp ?? auth.t;

  const bottomTabs: Array<{
    key: NavTab | "menu";
    label: string;
    icon: LucideIcon;
    count?: number;
    urgent?: boolean;
    hasAlert?: boolean;
    isAction?: boolean;
  }> = [
    {
      key: "dashboard-overview",
      label: t("Home", "الرئيسية"),
      icon: LayoutDashboard,
    },
    {
      key: "properties-management",
      label: t("Properties", "العقارات"),
      icon: Building2,
      count: pendingVerification > 0 ? pendingVerification : undefined,
      hasAlert: pendingVerification > 0,
    },
    {
      key: "bookings-and-reservations",
      label: t("Bookings", "الحجوزات"),
      icon: Calendar,
    },
    {
      key: "financials-and-payouts",
      label: t("Finance", "المالية"),
      icon: WalletCards,
      count: pendingPayoutsCount > 0 ? pendingPayoutsCount : undefined,
      urgent: overduePayoutsCount > 0,
    },
    {
      key: "menu",
      label: t("Menu", "القائمة"),
      icon: mobileMenuOpen ? X : Menu,
      isAction: true,
    },
  ];

  const isMenuCurrent = mobileMenuOpen || SECONDARY_MENU_TABS.has(activeTab);

  return (
    <nav
      dir={dir}
      className="xl:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#0c0d1b]/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800/80 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)] transition-colors"
      aria-label={t("Mobile & Tablet Navigation", "التنقل عبر الجوال والتابلت")}
    >
      <div className="flex items-center justify-center gap-1 sm:gap-3 h-16 max-w-md sm:max-w-xl mx-auto px-2 sm:px-3">
        {bottomTabs.map((tab) => {
          const Icon = tab.icon;
          const isCurrent = tab.isAction ? isMenuCurrent : !mobileMenuOpen && activeTab === tab.key;

          const badgeClasses = tab.urgent
            ? "bg-rose-600 text-white border-white dark:border-slate-900"
            : tab.hasAlert
            ? "bg-amber-500 text-white border-white dark:border-slate-900"
            : isCurrent
            ? "bg-[#4F2396] text-white border-white dark:border-slate-900"
            : "bg-purple-100 dark:bg-purple-900/60 text-[#4F2396] dark:text-purple-200 border-purple-200 dark:border-purple-800";

          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                if (tab.isAction) {
                  onOpenMenu();
                } else {
                  onSelectTab(tab.key as NavTab);
                }
              }}
              aria-current={isCurrent ? "page" : undefined}
              className={`flex flex-col items-center justify-center flex-1 h-full py-1 transition active:scale-95 cursor-pointer min-w-0 ${
                isCurrent
                  ? "text-[#4F2396] dark:text-purple-300"
                  : "text-slate-500 dark:text-slate-400 hover:text-[#4F2396] dark:hover:text-purple-300"
              }`}
            >
              <div className="relative flex items-center justify-center">
                <div
                  className={`flex items-center justify-center w-10 h-7 rounded-xl transition-colors ${
                    isCurrent
                      ? "bg-purple-50 dark:bg-purple-950/60 text-[#4F2396] dark:text-purple-300 shadow-2xs"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  <Icon
                    size={20}
                    className={
                      isCurrent
                        ? "text-[#4F2396] dark:text-purple-300 stroke-[2.4]"
                        : "text-slate-400 dark:text-slate-500"
                    }
                  />
                </div>
                {typeof tab.count === "number" && tab.count > 0 && (
                  <span
                    className={`absolute -top-1 -end-2 rounded-full px-1.5 py-0.2 text-[9px] font-black leading-tight border tabular-nums ${badgeClasses}`}
                  >
                    {tab.count > 99 ? "99+" : tab.count}
                  </span>
                )}
              </div>
              <span
                className={`mt-0.5 text-[11px] sm:text-xs leading-none truncate max-w-full ${
                  isCurrent
                    ? "font-black text-[#4F2396] dark:text-purple-300"
                    : "font-semibold text-slate-500 dark:text-slate-400"
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
