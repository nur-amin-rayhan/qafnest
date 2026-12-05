"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Building2,
  Calendar,
  Headphones,
  WalletCards,
  Tag,
  Award,
  Users,
  MessageSquare,
  Settings,
  Globe,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { getAdminTabHref } from "@/lib/adminRoutes";
import type { NavTab } from "./types";

interface AdminSidebarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  pendingPayoutsCount?: number;
  overduePayoutsCount?: number;
  onNavItemClick?: () => void;
  userEmail?: string;
  onSignOut?: () => void;
  onRefresh?: () => void;
}

interface NavGroup {
  title: string;
  items: Array<{ id: NavTab; label: string }>;
}

const NAV_ICONS: Record<NavTab, LucideIcon> = {
  "dashboard-overview": LayoutDashboard,
  "properties-management": Building2,
  "bookings-and-reservations": Calendar,
  "helpline-booking": Headphones,
  "financials-and-payouts": WalletCards,
  "promotions-and-coupons": Tag,
  "loyalty-and-rewards": Award,
  "user-management": Users,
  "guest-reviews": MessageSquare,
  "settings": Settings,
};

export default function AdminSidebar({
  activeTab,
  setActiveTab,
  pendingPayoutsCount = 0,
  overduePayoutsCount = 0,
  onNavItemClick,
  userEmail,
  onSignOut,
  onRefresh,
}: AdminSidebarProps) {
  const { dir, lang, toggleLang, isDark, toggleTheme, t, mobileSidebarOpen, setMobileSidebarOpen } =
    useAdminAuth();

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileSidebarOpen, setMobileSidebarOpen]);

  const navGroups: NavGroup[] = [
    {
      title: t("Operations", "العمليات"),
      items: [
        {
          id: "dashboard-overview",
          label: t("Dashboard", "لوحة التحكم"),
        },
        {
          id: "properties-management",
          label: t("Properties", "العقارات"),
        },
        {
          id: "bookings-and-reservations",
          label: t("Bookings", "الحجوزات"),
        },
        {
          id: "helpline-booking",
          label: t("Helpline Booking", "الحجز الهاتفي"),
        },
      ],
    },
    {
      title: t("Finance & Growth", "المالية والنمو"),
      items: [
        {
          id: "financials-and-payouts",
          label: t("Financials & Payouts", "المالية والمدفوعات"),
        },
        {
          id: "promotions-and-coupons",
          label: t("Promotions", "العروض والخصومات"),
        },
        {
          id: "loyalty-and-rewards",
          label: t("Loyalty", "نقاط الولاء"),
        },
      ],
    },
    {
      title: t("Platform", "المنصة"),
      items: [
        {
          id: "user-management",
          label: t("Users", "المستخدمون"),
        },
        {
          id: "guest-reviews",
          label: t("Reviews", "التقييمات"),
        },
        {
          id: "settings",
          label: t("Settings", "الإعدادات"),
        },
      ],
    },
  ];

  return (
    <>
      {mobileSidebarOpen && (
        <div
          role="presentation"
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-[45] bg-black/40 backdrop-blur-sm xl:hidden transition-opacity"
        />
      )}

      <aside
        dir={dir}
        className={`fixed top-0 bottom-0 start-0 h-full w-[280px] sm:w-[300px] max-w-[85vw] xl:w-64 bg-white dark:bg-[#0E0D16] z-50 flex flex-col justify-between border-e border-[#E5E7EB] dark:border-slate-800 transition-transform duration-300 ease-in-out ${
          mobileSidebarOpen
            ? "translate-x-0"
            : dir === "rtl"
            ? "translate-x-full xl:translate-x-0"
            : "-translate-x-full xl:translate-x-0"
        }`}
      >
        <div className="flex flex-col flex-1 min-h-0">
          {/* Brand Header */}
          <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200/90 dark:border-slate-800 shrink-0">
            <Link
              href={getAdminTabHref("dashboard-overview")}
              onClick={(e) => {
                e.preventDefault();
                setActiveTab("dashboard-overview");
                setMobileSidebarOpen(false);
                onNavItemClick?.();
              }}
              className="flex items-center gap-2.5 min-w-0"
            >
              <div className="flex flex-col min-w-0 leading-tight">
                <span dir="ltr" className="text-[22px] font-black tracking-[-0.05em] text-[#4F2396] dark:text-white truncate">
                  Qaf<span className="text-[#7c3aed] dark:text-violet-300">Nest</span>
                  <span className="text-[#FF9750]">.</span>
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500 font-medium truncate">
                  {t("Admin Hub", "لوحة الإدارة")}
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="xl:hidden p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title={t("Close Menu", "إغلاق القائمة")}
            >
              <X size={18} />
            </button>
          </div>

          {/* Grouped Navigation */}
          <nav className="flex-1 overflow-y-auto px-3 py-3.5 space-y-4">
            {navGroups.map((group) => (
              <div key={group.title} className="space-y-1">
                <div className="px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {group.title}
                </div>

                {group.items.map((item) => {
                  const isActive = activeTab === item.id;
                  const IconComp = NAV_ICONS[item.id] || LayoutDashboard;
                  return (
                    <Link
                      key={item.id}
                      href={getAdminTabHref(item.id)}
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveTab(item.id);
                        setMobileSidebarOpen(false);
                        onNavItemClick?.();
                      }}
                      className={`group flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                        isActive
                          ? "bg-purple-50 dark:bg-purple-950/40 text-[#4F2396] dark:text-purple-300 font-semibold"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100 font-medium"
                      }`}
                    >
                      <IconComp
                        size={18}
                        strokeWidth={1.75}
                        className={`shrink-0 ${
                          isActive
                            ? "text-[#4F2396] dark:text-purple-400"
                            : "text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                        }`}
                      />

                      <span className="truncate flex-1" title={item.label}>
                        {item.label}
                      </span>

                      {item.id === "financials-and-payouts" && pendingPayoutsCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums font-semibold shrink-0 ${
                            overduePayoutsCount > 0
                              ? "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300"
                              : "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                          }`}
                        >
                          {pendingPayoutsCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Mobile/Tablet Drawer Quick Controls (< xl) */}
        <div className="xl:hidden px-3 py-3 border-t border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2.5 shrink-0">
          <div className={`grid gap-2 ${onRefresh ? "grid-cols-3" : "grid-cols-2"}`}>
            <button
              type="button"
              onClick={toggleLang}
              className="flex items-center justify-center gap-1.5 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#4F2396] transition cursor-pointer"
            >
              <Globe size={14} className="text-[#4F2396] dark:text-purple-300 shrink-0" />
              <span className="truncate">{lang === "ar" ? "English" : "العربية"}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center justify-center gap-1.5 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#4F2396] transition cursor-pointer"
            >
              {isDark ? (
                <Sun size={14} className="text-amber-400 shrink-0" />
              ) : (
                <Moon size={14} className="text-[#4F2396] shrink-0" />
              )}
              <span className="truncate">{isDark ? t("Light", "فاتح") : t("Dark", "داكن")}</span>
            </button>
            {onRefresh && (
              <button
                type="button"
                onClick={() => {
                  onRefresh();
                  setMobileSidebarOpen(false);
                }}
                className="flex items-center justify-center gap-1.5 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#4F2396] transition cursor-pointer"
              >
                <RefreshCw size={13} className="shrink-0" />
                <span className="truncate">{t("Sync", "تحديث")}</span>
              </button>
            )}
          </div>

          {onSignOut && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-full bg-purple-100 dark:bg-purple-950/60 text-[#4F2396] dark:text-purple-300 flex items-center justify-center font-bold text-[11px] shrink-0">
                  {(userEmail?.split("@")[0] || "AD").slice(0, 2).toUpperCase()}
                </div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {userEmail?.split("@")[0] || t("Admin", "المدير")}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileSidebarOpen(false);
                  onSignOut();
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer shrink-0"
              >
                <LogOut size={13} />
                <span>{t("Sign out", "خروج")}</span>
              </button>
            </div>
          )}
        </div>

        {/* Live Sync Status Footer */}
        <div className="px-4 py-3 border-t border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {t("Live sync", "مزامنة فورية")}
            </span>
          </div>
          <a
            href="tel:+966576707709"
            className="text-xs font-mono text-[#4F2396] dark:text-purple-400 font-semibold hover:underline"
          >
            0576707709
          </a>
        </div>
      </aside>
    </>
  );
}
