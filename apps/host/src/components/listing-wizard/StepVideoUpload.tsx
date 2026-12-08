"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Film, Loader2, ShieldCheck, Trash2, Upload } from "lucide-react";
import {
  QAFNEST_YOUTUBE_TITLE_PREFIX,
  YOUTUBE_VIDEO_TITLE_MAX_LENGTH,
  buildYouTubeEmbedUrl,
} from "@qafnest/shared/youtubeService";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";

interface StepVideoUploadProps {
  videos: string[];
  propertyTitle: string;
  propertyTitleAr: string;
  onChangeVideos: (next: string[]) => void;
  onSkip: () => void;
  t: (en: string, ar: string) => string;
}

export function StepVideoUpload({
  videos,
  propertyTitle,
  propertyTitleAr,
  onChangeVideos,
  onSkip,
  t,
}: StepVideoUploadProps) {
  const [titleLanguage, setTitleLanguage] = useState<"en" | "ar">("en");
  const [title, setTitle] = useState(propertyTitle.trim() || propertyTitleAr.trim());
  const [titleEdited, setTitleEdited] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [oauthAuthorized, setOauthAuthorized] = useState(false);
  const fullTitle = useMemo(() => `${QAFNEST_YOUTUBE_TITLE_PREFIX}${title.trim()}`, [title]);
  const titleLength = Array.from(fullTitle).length;

  useEffect(() => {
    if (titleEdited) return;
    const nextTitle =
      titleLanguage === "ar"
        ? propertyTitleAr.trim() || propertyTitle.trim()
        : propertyTitle.trim() || propertyTitleAr.trim();
    if (nextTitle) {
      setTitle(nextTitle);
    }
  }, [propertyTitle, propertyTitleAr, titleLanguage, titleEdited]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const checkAuthorized = () => {
      const params = new URLSearchParams(window.location.search);
      const hasParam = params.get("yt_oauth") === "connected";
      const hasCookie = document.cookie
        .split(";")
        .some((part) => part.trim().startsWith("qafnest_yt_oauth_verified=1"));
      if (hasParam || hasCookie) {
        setOauthAuthorized(true);
        return true;
      }
      return false;
    };

    checkAuthorized();

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data && typeof event.data === "object" && event.data.type === "qafnest_yt_oauth_connected") {
        setOauthAuthorized(true);
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === "qafnest_yt_oauth_connected_at") {
        setOauthAuthorized(true);
      }
    };
    const onFocus = () => {
      checkAuthorized();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") checkAuthorized();
    };

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel("qafnest_yt_oauth");
        channel.onmessage = (event) => {
          if (event.data && typeof event.data === "object" && event.data.type === "qafnest_yt_oauth_connected") {
            setOauthAuthorized(true);
          }
        };
      }
    } catch {}

    const pollId = window.setInterval(() => {
      if (checkAuthorized()) {
        window.clearInterval(pollId);
      }
    }, 600);

    window.addEventListener("message", onMessage);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(pollId);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      try {
        channel?.close();
      } catch {}
    };
  }, []);

  const startGoogleOAuth = () => {
    if (typeof window === "undefined") return;
    const width = 540;
    const height = 700;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
    const popup = window.open(
      "/api/auth/youtube/connect?start=1&popup=1",
      "qafnest_yt_oauth",
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );
    if (popup) {
      popup.focus();
      return;
    }

    // Fallback when popups are blocked: preserve draft with mode=resume (never mode=new)
    const current = new URL(window.location.href);
    current.searchParams.delete("yt_oauth");
    if (!current.searchParams.get("edit")) {
      current.searchParams.set("mode", "resume");
    }
    const returnTo = `${current.pathname}${current.search}`;
    window.location.assign(
      `/api/auth/youtube/connect?start=1&returnTo=${encodeURIComponent(returnTo)}`
    );
  };

  const selectLanguage = (language: "en" | "ar") => {
    setTitleLanguage(language);
    if (!titleEdited) {
      setTitle(language === "ar" ? propertyTitleAr.trim() || propertyTitle.trim() : propertyTitle.trim() || propertyTitleAr.trim());
    }
  };

  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    if (!acceptedTerms) {
      setError(t("Please confirm the data use and YouTube terms before uploading.", "يرجى الموافقة على استخدام البيانات وشروط يوتيوب قبل الرفع."));
      return;
    }
    if (!title.trim() || titleLength > YOUTUBE_VIDEO_TITLE_MAX_LENGTH) {
      setError(t("Enter a title of 100 characters or fewer, including the QafNest prefix.", "أدخل عنوانًا لا يتجاوز 100 حرف، بما في ذلك بادئة قاف نست."));
      return;
    }
    if (!file.type.startsWith("video/")) {
      setError(t("Choose a video file.", "اختر ملف فيديو."));
      return;
    }

    setUploading(true);
    try {
      let authToken: string | undefined;
      try {
        if (isFirebaseConfigured()) {
          const fbUser = getFirebaseAuth().currentUser;
          if (fbUser) authToken = await fbUser.getIdToken();
        }
      } catch {}

      const sessionResponse = await fetch("/api/host/youtube/upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          action: "create_session",
          title: fullTitle,
          description: `Property tour for ${title.trim()}`,
          mimeType: file.type || "video/mp4",
          fileSize: file.size,
          privacyStatus: "unlisted",
        }),
      });
      const session = (await sessionResponse.json().catch(() => ({}))) as { uploadUrl?: string; message?: string };
      if (!sessionResponse.ok || !session.uploadUrl) {
        throw new Error(session.message || t("Could not start the YouTube upload. Please try again.", "تعذر بدء الرفع إلى يوتيوب. حاول مرة أخرى."));
      }
      const uploadResponse = await fetch(session.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "video/mp4" },
        body: file,
      });
      const result = (await uploadResponse.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
      if (!uploadResponse.ok || !result.id) {
        throw new Error(result.error?.message || t("YouTube could not finish the upload. Please try again.", "تعذر على يوتيوب إكمال الرفع. حاول مرة أخرى."));
      }
      onChangeVideos([...videos, `https://www.youtube.com/watch?v=${result.id}`]);
      setAcceptedTerms(false);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : t("Video upload failed.", "فشل رفع الفيديو."));
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="space-y-5" aria-labelledby="video-step-title">
      <header>
        <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-[#4F2396]"><Film size={20} /></div>
        <h1 id="video-step-title" className="text-2xl font-black text-slate-900">{t("Add a video tour?", "هل تريد إضافة جولة فيديو؟")}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{t("A video is optional. It will be uploaded to QafNest’s official YouTube channel and shown with your property listing. You can skip this step and submit your listing without a video.", "الفيديو اختياري. سيُرفع إلى قناة قاف نست الرسمية على يوتيوب ويظهر مع إعلانك. يمكنك تخطي هذه الخطوة وإرسال الإعلان دون فيديو.")}</p>
      </header>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
        <div>
          <label htmlFor="video-title-language" className="mb-1.5 block text-xs font-bold text-slate-700">{t("Video title language", "لغة عنوان الفيديو")}</label>
          <select id="video-title-language" value={titleLanguage} onChange={(event) => selectLanguage(event.target.value as "en" | "ar")} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm">
            <option value="en">English</option><option value="ar">العربية</option>
          </select>
        </div>
        <div>
          <label htmlFor="video-title" className="mb-1.5 block text-xs font-bold text-slate-700">{t("YouTube video title", "عنوان فيديو يوتيوب")}</label>
          <div className="flex rounded-xl border border-slate-300 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100">
            <span className="flex shrink-0 items-center rounded-s-xl bg-slate-50 px-3 text-sm font-bold text-[#4F2396]">QafNest ·</span>
            <input id="video-title" dir={titleLanguage === "ar" ? "rtl" : "ltr"} value={title} maxLength={YOUTUBE_VIDEO_TITLE_MAX_LENGTH - Array.from(QAFNEST_YOUTUBE_TITLE_PREFIX).length} onChange={(event) => { setTitle(event.target.value); setTitleEdited(true); }} className="min-w-0 flex-1 rounded-e-xl bg-transparent px-3 py-2.5 text-sm outline-none" placeholder={titleLanguage === "ar" ? "عنوان العقار" : "Property title"} />
          </div>
          <div className="mt-1 flex justify-between gap-2 text-[11px] text-slate-500"><span>{t("The full title will appear on YouTube exactly as shown.", "سيظهر العنوان الكامل على يوتيوب كما هو موضح.")}</span><span>{titleLength}/{YOUTUBE_VIDEO_TITLE_MAX_LENGTH}</span></div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800" dir={titleLanguage === "ar" ? "rtl" : "ltr"} aria-live="polite">{fullTitle}</div>

        <label className="flex items-start gap-2.5 text-xs leading-5 text-slate-600">
          <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} className="mt-1 h-4 w-4 accent-[#4F2396]" />
          <span>{t("I agree that QafNest will use the selected video and title to upload a property tour to its official YouTube channel, and I agree to be bound by the", "أوافق على استخدام قاف نست للفيديو والعنوان المحددين لرفع جولة العقار إلى قناتها الرسمية على يوتيوب، وأوافق على الالتزام بـ")}{" "}<a className="font-bold text-[#4F2396] underline" href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">{t("YouTube Terms of Service", "شروط خدمة يوتيوب")}</a>{" "}{t("and have read the QafNest", "وأقر بأنني قرأت")}{" "}<a className="font-bold text-[#4F2396] underline" href="https://www.qafnest.com/en/privacy-policy" target="_blank" rel="noreferrer">{t("Privacy Policy", "سياسة الخصوصية")}</a>.</span>
        </label>

        {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}

        {!oauthAuthorized ? (
          <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3.5 space-y-3">
            <div className="flex items-start gap-2.5">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#4F2396]" />
              <div className="space-y-1 text-xs leading-5 text-slate-700">
                <p className="font-bold text-slate-900">
                  {t("Step 1: Authorize YouTube Upload with Google", "الخطوة ١: تفويض رفع الفيديو عبر Google")}
                </p>
                <p>
                  {t(
                    "Connect Google OAuth (youtube.upload) to enable property tour video uploads. After approving, you will return directly to this step.",
                    "قم بتفويض صلاحية رفع يوتيوب عبر Google (youtube.upload) لتفعيل رفع جولة الفيديو، وستعود تلقائياً إلى هذه الخطوة."
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={startGoogleOAuth}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#4F2396] px-4 py-3 text-sm font-extrabold text-white transition hover:bg-[#3d1979]"
            >
              <span>{t("Continue with Google to Upload Video", "المتابعة عبر Google لرفع الفيديو")}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              <span className="inline-flex items-center gap-1.5 font-bold">
                <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                {t("Google YouTube Upload Authorized", "تم تفويض رفع الفيديو عبر Google")}
              </span>
              <button
                type="button"
                onClick={startGoogleOAuth}
                className="cursor-pointer font-semibold text-[#4F2396] underline underline-offset-2 hover:opacity-80"
              >
                {t("Re-authorize", "إعادة التفويض")}
              </button>
            </div>
            <label className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold text-white ${uploading || !acceptedTerms || !title.trim() || titleLength > YOUTUBE_VIDEO_TITLE_MAX_LENGTH ? "cursor-not-allowed bg-slate-400" : "bg-[#4F2396] hover:bg-[#3d1979]"}`}>
              {uploading ? <><Loader2 size={17} className="animate-spin" />{t("Uploading to YouTube…", "جارٍ الرفع إلى يوتيوب…")}</> : <><Upload size={17} />{t("Choose video and upload", "اختر فيديو وارفعه")}</>}
              <input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={uploading || !acceptedTerms || !title.trim() || titleLength > YOUTUBE_VIDEO_TITLE_MAX_LENGTH} onChange={upload} className="sr-only" />
            </label>
          </div>
        )}
      </div>

      {videos.length > 0 && <ul className="space-y-2">{videos.map((video, index) => <li key={`${video}-${index}`} className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3"><a href={video} target="_blank" rel="noreferrer" className="min-w-0 truncate text-sm font-bold text-emerald-800">{t("Uploaded video", "الفيديو المرفوع")} {index + 1}</a><button type="button" onClick={() => onChangeVideos(videos.filter((_, itemIndex) => itemIndex !== index))} aria-label={t("Remove video", "حذف الفيديو")} className="rounded-lg p-2 text-rose-600 hover:bg-rose-100"><Trash2 size={16} /></button></li>)}</ul>}

      {videos.length === 0 && <div className="rounded-xl border border-dashed border-slate-300 p-3 text-xs leading-5 text-slate-500">{t("No video selected. You can continue without one.", "لم يتم اختيار فيديو. يمكنك المتابعة بدونه.")}</div>}
      <button type="button" onClick={onSkip} disabled={uploading} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{t("Skip video and continue", "تخطي الفيديو والمتابعة")}</button>
      {videos.map((video) => { const embed = buildYouTubeEmbedUrl(video); return embed ? <iframe key={video} src={embed} title={t("Uploaded property video", "فيديو العقار المرفوع")} className="aspect-video w-full rounded-xl" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /> : null; })}
    </section>
  );
}
