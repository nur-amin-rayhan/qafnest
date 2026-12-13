"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileText,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { usePublicCmsWorkspace, sanitizeCmsHtml } from "@/lib/cms/usePublicCmsWorkspace";
import { localizePath } from "@/lib/localization/localeHelper";
import { POLICY_CHAPTERS } from "./policyChaptersData";
import type { PublicCmsLegalPage, PublicCmsWorkspace } from "@/lib/cms/serverCmsWorkspace";
import {
  STRICT_PRIVACY_POLICY_CONTENT,
  STRICT_TERMS_CONDITIONS_CONTENT,
} from "@qafnest/shared/googleYoutubeLegalContent";

interface StandalonePolicyChapterViewProps {
  slug: "privacy-policy" | "terms-and-conditions";
  initialCms?: PublicCmsWorkspace;
}

const DIRECT_ROUTE_MAP: Record<string, string> = {
  "terms-and-conditions": "/terms-and-conditions",
  "privacy-policy": "/privacy-policy",
};

export default function StandalonePolicyChapterView({
  slug,
  initialCms,
}: StandalonePolicyChapterViewProps) {
  const { language } = useApp();
  const { workspace: clientWorkspace } = usePublicCmsWorkspace();
  const cms = clientWorkspace || initialCms;

  const isAr = language === "ar";
  const label = (en: string, ar: string) => (isAr ? ar : en);

  const chapter =
    POLICY_CHAPTERS.find((c) => c.slug === slug) || POLICY_CHAPTERS[0];

  const cleanSlug = slug.replace(/-/g, "").toLowerCase();
  const cmsPage = cms?.legalPages?.find(
    (p: PublicCmsLegalPage) =>
      p.showSection !== false &&
      (p.slug === slug || p.slug.replace(/-/g, "").toLowerCase() === cleanSlug)
  );
  const fallbackContent =
    slug === "privacy-policy"
      ? STRICT_PRIVACY_POLICY_CONTENT
      : STRICT_TERMS_CONDITIONS_CONTENT;
  const rawHtml =
    cmsPage?.content?.[language] ||
    (isAr ? cmsPage?.content?.ar : cmsPage?.content?.en) ||
    fallbackContent[language] ||
    fallbackContent.en;

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 pb-20">
      {/* Executive Legal Header */}
      <header className="mb-10 sm:mb-12 border-b border-slate-200/80 dark:border-white/10 pb-8 sm:pb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/50 border border-purple-200/70 dark:border-purple-800/60 text-[#4F2396] dark:text-purple-300 text-xs font-semibold mb-4">
          <Scale className="w-3.5 h-3.5" />
          <span>
            {label(
              "QafNest Legal & Regulatory Governance",
              "مركز الحوكمة والامتثال القانوني · قاف نست"
            )}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.25]">
          {label(chapter.labelEn, chapter.labelAr)}
        </h1>

        <p className="mt-3.5 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
          {label(chapter.descEn, chapter.descAr)}
        </p>

        {/* Official Regulatory & API Compliance Badges */}
        <div className="mt-6 flex flex-wrap items-center gap-2.5 text-xs sm:text-[13px] text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02] font-semibold text-slate-800 dark:text-slate-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            {label("Qafnest Establishment", "مؤسسة قاف نست · Qafnest Establishment")}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02]">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            {label("CR / License #7037051153", "سجل تجاري / ترخيص 7037051153")}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02]">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            {label("VAT No: 311864954200003", "الرقم الضريبي: 311864954200003")}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02]">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            {label("Saudi PDPL & SDAIA Compliant", "متوافق مع نظام سدايا لحماية البيانات")}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#4F2396] dark:text-purple-400" />
            {label("Google & YouTube API Policy Compliant", "متوافق مع سياسات Google وYouTube API")}
          </span>
        </div>
      </header>

      {/* 2-Column Executive Layout matching Host Portal & Unified Policy Charter */}
      <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-8 xl:gap-12 items-start">
        {/* Sticky Governance Navigation Sidebar */}
        <aside className="lg:sticky lg:top-28 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#12101A] p-5 space-y-4 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <FileText className="w-3.5 h-3.5 text-[#4F2396] dark:text-purple-400" />
            <span>{label("Legal Documents", "الوثائق القانونية")}</span>
          </div>

          <nav className="space-y-1.5">
            {POLICY_CHAPTERS.map((item) => {
              const isActive = item.slug === slug;
              const targetHref = DIRECT_ROUTE_MAP[item.slug]
                ? localizePath(DIRECT_ROUTE_MAP[item.slug], language)
                : `${localizePath("/policies", language)}#${item.slug}`;

              return (
                <Link
                  key={item.slug}
                  href={targetHref}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-[#4F2396] text-white shadow-xs"
                      : "text-slate-700 dark:text-slate-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:text-[#4F2396] dark:hover:text-purple-300"
                  }`}
                >
                  <span>{label(item.labelEn, item.labelAr)}</span>
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      isActive ? "text-purple-200" : "text-slate-400"
                    }`}
                  >
                    {item.num}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-slate-200/80 dark:border-white/10 space-y-2">
            <Link
              href={localizePath("/policies", language)}
              className="inline-flex items-center justify-between w-full rounded-xl bg-slate-50 dark:bg-white/[0.03] px-3.5 py-2.5 text-xs font-semibold text-[#4F2396] dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition"
            >
              <span>{label("Unified 5-Chapter Charter", "الميثاق الموحد الكامل")}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href={localizePath("/contact", language)}
              className="inline-flex items-center justify-between w-full rounded-xl bg-slate-50 dark:bg-white/[0.03] px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition"
            >
              <span>{label("Contact Legal & Privacy Desk", "تواصل مع الإدارة القانونية")}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </aside>

        {/* Main Policy Document Card */}
        <article
          id={slug}
          className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#12101A] p-6 sm:p-10 shadow-xs"
        >
          <header className="pb-6 mb-8 border-b border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs sm:text-sm font-bold text-slate-400">
                {label(`Chapter ${chapter.num}`, `القسم ${chapter.num}`)}
              </span>
              <span className={`text-xs font-bold px-3 py-0.5 rounded-full ${chapter.badgeColor}`}>
                {label(chapter.badgeEn, chapter.badgeAr)}
              </span>
              <span className="text-xs sm:text-sm text-slate-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{label(chapter.readTimeEn, chapter.readTimeAr)}</span>
              </span>
            </div>

            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {label("Effective & Updated: December 2026", "تاريخ السريان والتحديث: ديسمبر ٢٠٢٦")}
            </span>
          </header>

          <div
            className="prose prose-slate dark:prose-invert max-w-none text-[15.5px] sm:text-[16.5px] leading-[1.85] sm:leading-[1.9] text-slate-700 dark:text-slate-200 font-normal [&>h2]:text-xl [&>h2]:sm:text-2xl [&>h2]:font-bold [&>h2]:mt-6 [&>h2]:mb-3 [&>h3]:text-xl [&>h3]:sm:text-2xl [&>h4]:text-lg [&>h4]:sm:text-xl [&>p]:mb-5 [&>ul]:mb-5 [&>li]:leading-relaxed [&_a]:text-[#4F2396] dark:[&_a]:text-violet-300 [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:opacity-80"
            dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(rawHtml) }}
          />
        </article>
      </div>
    </main>
  );
}
