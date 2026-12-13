"use client";

import React from "react";
import Link from "next/link";
import { Scale, CheckCircle2, FileText, ArrowUpRight } from "lucide-react";
import { useHostAuth } from "@/context/HostAuthContext";
import { HostPortalPageShell } from "./HostPortalPageShell";
import {
  sanitizeHostCmsHtml,
  type HostCmsLegalPage,
  type HostCmsWorkspace,
} from "@/lib/cms/hostCmsTypes";

interface HostTermsViewProps {
  initialCms: HostCmsWorkspace;
}

export function HostTermsView({ initialCms }: HostTermsViewProps) {
  const { lang, t } = useHostAuth();
  const pages: HostCmsLegalPage[] = initialCms.legalPages || [];

  return (
    <HostPortalPageShell>
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 pb-20">
        <header className="mb-10 sm:mb-12 border-b border-slate-200/80 dark:border-white/10 pb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/50 border border-purple-200/70 dark:border-purple-800/60 text-[#4F2396] dark:text-purple-300 text-xs font-semibold mb-4">
            <Scale className="w-3.5 h-3.5" />
            <span>{t("QafNest Business · Host Governance", "أعمال قاف نست · حوكمة المضيفين")}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.25]">
            {t("Host Terms of Use & Policies", "شروط استخدام المضيفين والسياسات")}
          </h1>

          <p className="mt-3 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            {t(
              "Terms, licensing standards, payout rules, and data protection guidelines tailored for QafNest property hosts in the Kingdom of Saudi Arabia.",
              "الشروط والأحكام، ومعايير التراخيص، وقواعد التحويلات المالية، وحماية البيانات المخصصة لمضيفي العقارات على منصة قاف نست في المملكة العربية السعودية."
            )}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02] font-semibold text-slate-800 dark:text-slate-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              {t("Qafnest Establishment", "مؤسسة قاف نست · Qafnest Establishment")}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02]">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              {t("CR / License #7037051153", "سجل تجاري / ترخيص 7037051153")}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02]">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              {t("VAT No: 311864954200003", "الرقم الضريبي: 311864954200003")}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02]">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              {t("SAMA SARIE 24h Payouts", "تحويلات سريع المعتمدة (ساما)")}
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8 xl:gap-12 items-start">
          {/* Sticky Table of Contents */}
          <aside className="lg:sticky lg:top-24 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#12101a] p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <FileText className="w-3.5 h-3.5 text-[#4F2396] dark:text-purple-400" />
              <span>{t("Policy Sections", "أقسام السياسات")}</span>
            </div>
            <nav className="space-y-1.5">
              {pages.map((page) => {
                const title = lang === "ar" ? page.title.ar || page.title.en : page.title.en || page.title.ar;
                return (
                  <a
                    key={page.id}
                    href={`#${page.slug}`}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:text-[#4F2396] dark:hover:text-purple-300 transition"
                  >
                    {title}
                  </a>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-slate-200/80 dark:border-white/10">
              <Link
                href={`/${lang}/contact`}
                className="inline-flex items-center justify-between w-full rounded-xl bg-slate-50 dark:bg-white/[0.03] px-3.5 py-2.5 text-xs font-semibold text-[#4F2396] dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition"
              >
                <span>{t("Need Host Legal Support?", "هل لديك استفسار قانوني؟")}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </aside>

          {/* Main Policy Articles */}
          <div className="space-y-8">
            {pages.map((page) => {
              const title = lang === "ar" ? page.title.ar || page.title.en : page.title.en || page.title.ar;
              const rawHtml =
                lang === "ar"
                  ? page.content.ar || page.content.en
                  : page.content.en || page.content.ar;
              const cleanHtml = sanitizeHostCmsHtml(rawHtml);

              return (
                <article
                  key={page.id}
                  id={page.slug}
                  className="scroll-mt-24 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#12101a] p-6 sm:p-8 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100 dark:border-white/10">
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                      {title}
                    </h2>
                    {page.updatedAt && (
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {t("Updated", "آخر تحديث")}: {String(page.updatedAt).slice(0, 10)}
                      </span>
                    )}
                  </div>

                  <div
                    className="prose prose-slate dark:prose-invert max-w-none text-[15px] sm:text-[16px] leading-[1.85] text-slate-700 dark:text-slate-200 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mt-6 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:sm:text-xl [&_h3]:font-bold [&_p]:text-sm [&_p]:sm:text-[15px] [&_p]:leading-relaxed [&_li]:text-sm [&_li]:leading-relaxed [&_strong]:text-slate-900 dark:[&_strong]:text-white [&_a]:text-[#4F2396] dark:[&_a]:text-purple-300 [&_a]:font-semibold [&_a]:underline [&_a]:decoration-[#4F2396]/50 dark:[&_a]:decoration-purple-400/60 [&_a]:underline-offset-4 hover:[&_a]:text-[#6D28D9] dark:hover:[&_a]:text-purple-200"
                    dangerouslySetInnerHTML={{ __html: cleanHtml }}
                  />
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </HostPortalPageShell>
  );
}
