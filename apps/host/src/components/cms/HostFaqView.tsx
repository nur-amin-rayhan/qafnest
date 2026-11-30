"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  HelpCircle,
  Search,
  ChevronDown,
  ChevronUp,
  Headphones,
  ArrowUpRight,
} from "lucide-react";
import { useHostAuth } from "@/context/HostAuthContext";
import { HostPortalPageShell } from "./HostPortalPageShell";
import type { HostCmsFaq, HostCmsWorkspace } from "@/lib/cms/hostCmsTypes";

interface HostFaqViewProps {
  initialCms: HostCmsWorkspace;
}

const CATEGORY_LABELS: Record<string, { en: string; ar: string }> = {
  all: { en: "All Topics", ar: "جميع المواضيع" },
  onboarding: { en: "Onboarding & Permits", ar: "التسجيل والتصاريح" },
  payouts: { en: "Payouts & Commissions", ar: "المستحقات والعمولات" },
  calendar: { en: "Pricing & Calendar", ar: "الأسعار والتقويم" },
  protection: { en: "Host Protection", ar: "حماية المضيف" },
  cancellations: { en: "Cancellations", ar: "سياسة الإلغاء" },
  compliance: { en: "Tax & Smart Locks", ar: "الضرائب والأقفال الذكية" },
  hosts: { en: "Hosting General", ar: "استضافة عامة" },
  helpline: { en: "Support & Helpline", ar: "الدعم والمساعدة" },
};

export function HostFaqView({ initialCms }: HostFaqViewProps) {
  const { lang, t } = useHostAuth();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [openId, setOpenId] = useState<string | null>(initialCms.faqs?.[0]?.id || null);

  const faqs: HostCmsFaq[] = useMemo(
    () => initialCms.faqs || [],
    [initialCms.faqs]
  );

  const categories = useMemo(() => {
    const keys = new Set<string>();
    for (const f of faqs) {
      if (f.category) keys.add(f.category.toLowerCase());
    }
    return ["all", ...Array.from(keys)];
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faqs.filter((f) => {
      if (activeCategory !== "all" && (f.category || "").toLowerCase() !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        f.question.en.toLowerCase().includes(q) ||
        f.question.ar.includes(search) ||
        f.answer.en.toLowerCase().includes(q) ||
        f.answer.ar.includes(search)
      );
    });
  }, [faqs, activeCategory, search]);

  return (
    <HostPortalPageShell>
      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 pb-20">
        <header className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/50 border border-purple-200/70 dark:border-purple-800/60 text-[#4F2396] dark:text-purple-300 text-xs font-semibold mb-4">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{t("QafNest Business · Host Help Center", "أعمال قاف نست · مركز مساعدة المضيفين")}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t("Host Frequently Asked Questions", "الأسئلة الشائعة للمضيفين")}
          </h1>

          <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {t(
              "Everything you need to know about listing your property, Ministry of Tourism permits, SAMA SARIE payouts, and host protection.",
              "كل ما تحتاج معرفته حول إدراج عقارك، وتصاريح وزارة السياحة، والتحويلات المالية عبر سريع، وبرنامج حماية المضيف."
            )}
          </p>

          {/* Search input */}
          <div className="mt-6 relative max-w-xl mx-auto">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-4 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Search host questions...", "ابحث في أسئلة المضيفين...")}
              className="w-full h-12 ps-11 pe-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12101a] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4F2396]/40"
            />
          </div>
        </header>

        {/* Category Filter Pills */}
        {categories.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
            {categories.map((cat) => {
              const labelObj = CATEGORY_LABELS[cat] || { en: cat, ar: cat };
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-[#4F2396] text-white shadow-xs"
                      : "bg-white dark:bg-[#12101a] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-[#4F2396]/40"
                  }`}
                >
                  {lang === "ar" ? labelObj.ar : labelObj.en}
                </button>
              );
            })}
          </div>
        )}

        {/* FAQ Accordion */}
        <div className="space-y-3">
          {filteredFaqs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#12101a] p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {t("No matching host FAQs found.", "لم يتم العثور على أسئلة مطابقة.")}
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const isOpen = openId === faq.id;
              const qText = lang === "ar" ? faq.question.ar || faq.question.en : faq.question.en || faq.question.ar;
              const aText = lang === "ar" ? faq.answer.ar || faq.answer.en : faq.answer.en || faq.answer.ar;

              return (
                <div
                  key={faq.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#12101a] overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : faq.id)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-4 text-start cursor-pointer hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition"
                  >
                    <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      {qText}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 shrink-0 text-[#4F2396] dark:text-purple-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 pt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-white/5">
                      {aText}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Support CTA */}
        <div className="mt-10 rounded-2xl border border-purple-200/70 dark:border-purple-800/40 bg-gradient-to-br from-purple-50 to-white dark:from-purple-950/30 dark:to-[#12101a] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-10 w-10 rounded-xl bg-[#4F2396] text-white flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t("Still have questions about hosting?", "هل لا تزال لديك أسئلة حول الاستضافة؟")}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                {t(
                  "Our dedicated Saudi Host Support desk is ready to help 24/7.",
                  "فريق دعم المضيفين في المملكة جاهز لمساعدتك على مدار الساعة."
                )}
              </p>
            </div>
          </div>

          <Link
            href={`/${lang}/contact`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F2396] hover:bg-[#3f1a7a] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold transition shrink-0"
          >
            <span>{t("Contact Host Support", "تواصل مع دعم المضيفين")}</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </HostPortalPageShell>
  );
}
