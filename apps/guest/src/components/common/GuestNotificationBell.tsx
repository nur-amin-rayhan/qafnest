"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Send } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { getGuestAuthorizationHeaders } from "@/lib/auth/clientAuthHeaders";
import { localizePath } from "@/lib/localization/localeHelper";

interface GuestNotificationItem {
  id: string;
  eventType: string;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
  url: string;
  read: boolean;
  createdAt: string;
}

export default function GuestNotificationBell() {
  const { language } = useApp();
  const { user, session } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<GuestNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [testing, setTesting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const headers = await getGuestAuthorizationHeaders(session);
      const res = await fetch("/api/notifications", { headers, cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        items?: GuestNotificationItem[];
        unreadCount?: number;
      };
      if (Array.isArray(data.items)) {
        setItems(data.items);
        setUnreadCount(Number(data.unreadCount || 0));
      }
    } catch {}
  }, [user, session]);

  useEffect(() => {
    if (!user) return;
    void loadNotifications();
    const timer = window.setInterval(() => void loadNotifications(), 30_000);
    return () => window.clearInterval(timer);
  }, [user, loadNotifications]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  if (!user) return null;

  const markAllRead = async () => {
    try {
      const headers = await getGuestAuthorizationHeaders(session);
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ markAll: true }),
      });
      setItems((prev) => prev.map((i) => ({ ...i, read: true })));
      setUnreadCount(0);
    } catch {}
  };

  const handleEnableAndTestPush = async () => {
    setTesting(true);
    try {
      const { requestPushNotificationToken } = await import("@/lib/firebase/messaging");
      const token = await requestPushNotificationToken();
      const headers = await getGuestAuthorizationHeaders(session);
      if (token) {
        await fetch("/api/notifications", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...headers },
          body: JSON.stringify({ action: "register_token", token }),
        });
      }
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ action: "test" }),
      });
      await loadNotifications();
    } catch {} finally {
      setTesting(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={language === "ar" ? "الإشعارات" : "Notifications"}
        className="relative flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:border-[#4F2396] transition cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`absolute top-11 z-50 w-80 sm:w-96 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12101A] p-4 shadow-2xl ${
            language === "ar" ? "left-0" : "right-0"
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              {language === "ar" ? "الإشعارات" : "Notifications"}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={testing}
                onClick={handleEnableAndTestPush}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4F2396] dark:text-violet-300 hover:underline cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3 h-3" />
                <span>{language === "ar" ? "تفعيل واختبار" : "Enable & Test"}</span>
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>{language === "ar" ? "قراءة الكل" : "Read all"}</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 max-h-72 overflow-y-auto space-y-2">
            {items.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {language === "ar" ? "لا توجد إشعارات حالياً" : "No notifications yet"}
              </p>
            ) : (
              items.map((item) => (
                <Link
                  key={item.id}
                  href={localizePath(item.url || "/my-bookings", language)}
                  onClick={() => setOpen(false)}
                  className={`block rounded-xl p-3 text-xs transition ${
                    item.read
                      ? "bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-slate-400"
                      : "bg-violet-50 dark:bg-violet-950/30 border border-violet-200/70 dark:border-violet-800/40 text-slate-900 dark:text-white"
                  }`}
                >
                  <div className="font-bold">
                    {language === "ar" ? item.titleAr : item.titleEn}
                  </div>
                  <p className="mt-0.5 text-[11px] opacity-85 line-clamp-2">
                    {language === "ar" ? item.bodyAr : item.bodyEn}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
