"use client";

import React, { useState } from "react";
import {
  PhoneCall,
  MessageCircle,
  Mail,
  MapPin,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { QAFNEST_SUPPORT_CONTACT } from "@qafnest/shared";
import { useHostAuth } from "@/context/HostAuthContext";
import { HostPortalPageShell } from "./HostPortalPageShell";
import type { HostCmsWorkspace } from "@/lib/cms/hostCmsTypes";

interface HostContactViewProps {
  initialCms: HostCmsWorkspace;
}

export function HostContactView({ initialCms }: HostContactViewProps) {
  const { lang, t } = useHostAuth();
  const cmsContact = initialCms.contactUs;

  const displayPhone =
    cmsContact?.phone?.trim() && !cmsContact.phone.includes("500000000")
      ? cmsContact.phone.trim()
      : QAFNEST_SUPPORT_CONTACT.displayPhone;
  const telHref = `tel:${displayPhone.replace(/[^\d+]/g, "")}`;

  const rawWhatsapp = cmsContact?.whatsapp?.trim();
  const whatsappDisplay =
    rawWhatsapp && !rawWhatsapp.includes("500000000")
      ? rawWhatsapp
      : QAFNEST_SUPPORT_CONTACT.displayPhone;
  const whatsappHref =
    rawWhatsapp && !rawWhatsapp.includes("500000000")
      ? rawWhatsapp.startsWith("http")
        ? rawWhatsapp
        : `https://wa.me/${rawWhatsapp.replace(/\D/g, "")}`
      : QAFNEST_SUPPORT_CONTACT.whatsappHref;

  const supportEmail =
    cmsContact?.businessEmail?.trim() ||
    cmsContact?.supportEmail?.trim() ||
    "support@qafnest.com";

  const addressText =
    lang === "ar"
      ? cmsContact?.address?.ar?.trim() || "4056، جدة 22262-7446، المملكة العربية السعودية"
      : cmsContact?.address?.en?.trim() || "4056, Jeddah 22262-7446, Kingdom of Saudi Arabia";

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("onboarding");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !message.trim()) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/host/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          subject,
          message: message.trim(),
          locale: lang,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(
          data.error ||
            t("Failed to send your message. Please try again.", "تعذر إرسال رسالتك. يرجى المحاولة مرة أخرى.")
        );
      }
      setSubmittedTicket(data.ticketNumber || "HOST-INQUIRY");
      setMessage("");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : t("Network error while sending message.", "حدث خطأ في الشبكة أثناء الإرسال.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <HostPortalPageShell>
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 pb-20">
        <header className="max-w-2xl mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/50 border border-purple-200/70 dark:border-purple-800/60 text-[#4F2396] dark:text-purple-300 text-xs font-semibold mb-4">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t("QafNest Business · Host Support", "أعمال قاف نست · دعم المضيفين")}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t("Contact Host Support", "تواصل مع دعم المضيفين")}
          </h1>

          <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {t(
              "Need help with property onboarding, Ministry of Tourism permits, payouts, or an active reservation? Reach our dedicated host team directly.",
              "هل تحتاج إلى مساعدة في إدراج عقارك، أو تصاريح وزارة السياحة، أو التحويلات المالية، أو حجز قائم؟ تواصل مع فريق دعم المضيفين مباشرة."
            )}
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Channels (CMS-driven) */}
          <div className="lg:col-span-5 space-y-4">
            <a
              href={telHref}
              className="flex items-start gap-4 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#12101a] p-5 hover:border-[#4F2396]/40 transition"
            >
              <div className="h-11 w-11 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-[#4F2396] dark:text-purple-300 flex items-center justify-center shrink-0">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t("Host Helpline (24/7)", "خط مساعدة المضيفين (24/7)")}
                </h2>
                <p dir="ltr" className="text-sm font-semibold text-[#4F2396] dark:text-purple-300 mt-1">
                  {displayPhone}
                </p>
              </div>
            </a>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#12101a] p-5 hover:border-emerald-500/40 transition"
            >
              <div className="h-11 w-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t("WhatsApp Business Support", "دعم واتساب أعمال")}
                </h2>
                <p dir="ltr" className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                  {whatsappDisplay}
                </p>
              </div>
            </a>

            <a
              href={`mailto:${supportEmail}`}
              className="flex items-start gap-4 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#12101a] p-5 hover:border-[#4F2396]/40 transition"
            >
              <div className="h-11 w-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t("Host Support Email", "البريد الإلكتروني لدعم المضيفين")}
                </h2>
                <p dir="ltr" className="text-sm font-semibold text-slate-700 dark:text-slate-300 mt-1">
                  {supportEmail}
                </p>
              </div>
            </a>

            <div className="flex items-start gap-4 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#12101a] p-5">
              <div className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t("Legal Entity & Registered Headquarters", "الكيان النظامي والمقر المسجل")}
                </h2>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {t(
                    "Qafnest Establishment (Qafnest Hotel & Tourism Services Establishment)",
                    "مؤسسة قاف نست (Qafnest Establishment) · فرع مؤسسة قاف نست للخدمات الفندقية والسياحية"
                  )}
                </p>
                <p className="font-mono text-xs text-slate-600 dark:text-slate-300">
                  {t(
                    "CR / License: 7037051153 · VAT: 311864954200003",
                    "سجل تجاري / ترخيص: 7037051153 · الرقم الضريبي: 311864954200003"
                  )}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{addressText}</p>
              </div>
            </div>
          </div>

          {/* Inquiry Form */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#12101a] p-6 sm:p-8 shadow-2xs">
            {submittedTicket ? (
              <div className="py-8 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {t("Your inquiry has been received!", "تم استلام رسالتك بنجاح!")}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  {t(
                    "Our Host Support team will contact you shortly. Reference ticket:",
                    "سيتواصل معك فريق دعم المضيفين قريباً. رقم التذكرة المرجعي:"
                  )}{" "}
                  <strong className="font-mono text-[#4F2396] dark:text-purple-300">
                    #{submittedTicket}
                  </strong>
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedTicket(null)}
                  className="inline-flex items-center justify-center rounded-xl bg-[#4F2396] hover:bg-[#3f1a7a] text-white px-5 py-2.5 text-xs font-semibold transition cursor-pointer"
                >
                  {t("Send another message", "إرسال رسالة أخرى")}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {t("Send a message to Host Support", "أرسل رسالة إلى دعم المضيفين")}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200/70 dark:border-purple-800/60 px-3 py-1 text-[11px] font-semibold text-[#4F2396] dark:text-purple-300">
                    {t("Portal: Host Portal", "البوابة: بوابة المضيفين")}
                  </span>
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t("Full Name *", "الاسم الكامل *")}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t("Enter your full name", "أدخل اسمك الكامل")}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F2396]/40"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t("Mobile Number *", "رقم الجوال *")}
                    </label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t("Enter your mobile number", "أدخل رقم الجوال")}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F2396]/40"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t("Email (Optional)", "البريد الإلكتروني (اختياري)")}
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t("Enter your email address", "أدخل بريدك الإلكتروني")}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F2396]/40"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t("Topic", "الموضوع")}
                    </label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F2396]/40"
                    >
                      <option value="onboarding">{t("Property Listing & Permits", "إدراج عقار والتصاريح")}</option>
                      <option value="payouts">{t("Payouts & ZATCA Invoices", "المستحقات والفواتير")}</option>
                      <option value="booking">{t("Active Reservation Support", "دعم حجز قائم")}</option>
                      <option value="protection">{t("Host Protection & Damages", "برنامج حماية المضيف")}</option>
                      <option value="general">{t("General Host Inquiry", "استفسار عام")}</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t("Message *", "الرسالة *")}
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t("How can our Host Support team assist you?", "كيف يمكن لفريق دعم المضيفين مساعدتك؟")}
                    className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4F2396]/40"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4F2396] hover:bg-[#3f1a7a] disabled:opacity-60 text-white px-6 py-3 text-sm font-semibold transition cursor-pointer w-full sm:w-auto"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>{submitting ? t("Sending...", "جاري الإرسال...") : t("Send Inquiry", "إرسال الرسالة")}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </HostPortalPageShell>
  );
}
