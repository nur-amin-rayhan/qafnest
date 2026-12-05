"use client";

import React, { useState } from "react";
import { Film, Link2, Loader2, Trash2, Upload } from "lucide-react";
import { buildYouTubeEmbedUrl, extractYouTubeVideoId } from "@qafnest/shared/youtubeService";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";

interface PropertyVideoUploadSectionProps {
  videos: string[];
  propertyTitle: string;
  onChangeVideos: (next: string[]) => void;
  t: (en: string, ar: string) => string;
}

export function PropertyVideoUploadSection({
  videos,
  propertyTitle,
  onChangeVideos,
  t,
}: PropertyVideoUploadSectionProps) {
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      let authToken: string | undefined;
      try {
        if (isFirebaseConfigured()) {
          const fbUser = getFirebaseAuth().currentUser;
          if (fbUser) authToken = await fbUser.getIdToken();
        }
      } catch {}

      const cleanTitle = propertyTitle.trim() || file.name.replace(/\.[^.]+$/, "");
      const cleanDesc = `Property tour for ${propertyTitle.trim() || "QafNest Stay"}`;
      const mimeType = file.type || "video/mp4";

      // 1. Primary path: Direct browser-to-YouTube resumable upload (no server file-size limit)
      let uploadedWatchUrl = "";
      try {
        const sessionRes = await fetch("/api/host/youtube/upload", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          },
          body: JSON.stringify({
            action: "create_session",
            title: `QafNest · ${cleanTitle}`,
            description: cleanDesc,
            mimeType,
            fileSize: file.size,
          }),
        });
        const sessionData = (await sessionRes.json().catch(() => ({}))) as {
          uploadUrl?: string;
          message?: string;
        };
        if (sessionRes.ok && sessionData.uploadUrl) {
          const directPut = await fetch(sessionData.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": mimeType },
            body: file,
          });
          const ytData = (await directPut.json().catch(() => ({}))) as { id?: string };
          if (directPut.ok && ytData.id) {
            uploadedWatchUrl = `https://www.youtube.com/watch?v=${ytData.id}`;
          }
        }
      } catch {
        // Fallback to server-proxied upload below if direct browser PUT is blocked
      }

      // 2. Fallback path: Server-proxied multipart upload
      if (!uploadedWatchUrl) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("title", cleanTitle);
        formData.append("description", cleanDesc);

        const res = await fetch("/api/host/youtube/upload", {
          method: "POST",
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
          body: formData,
        });

        const data = (await res.json().catch(() => ({}))) as {
          watchUrl?: string;
          message?: string;
        };

        if (!res.ok || !data.watchUrl) {
          throw new Error(
            data.message ||
              t("Failed to upload video. Please try again.", "فشل رفع الفيديو. حاول مرة أخرى.")
          );
        }
        uploadedWatchUrl = data.watchUrl;
      }

      if (!videos.includes(uploadedWatchUrl)) {
        onChangeVideos([...videos, uploadedWatchUrl]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Video upload failed.", "تعذر رفع الفيديو.")
      );
    } finally {
      setUploading(false);
    }
  };

  const handleAddYoutubeLink = () => {
    setError(null);
    const id = extractYouTubeVideoId(urlInput);
    if (!id) {
      setError(
        t(
          "Please enter a valid YouTube video URL.",
          "يرجى إدخال رابط فيديو يوتيوب صالح."
        )
      );
      return;
    }
    const normalized = `https://www.youtube.com/watch?v=${id}`;
    if (!videos.includes(normalized)) {
      onChangeVideos([...videos, normalized]);
    }
    setUrlInput("");
  };

  const handleRemoveVideo = (idx: number) => {
    onChangeVideos(videos.filter((_, i) => i !== idx));
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
            <Film size={15} className="text-[#4F2396]" />
            <span>{t("Property Video Tour (Optional)", "جولة فيديو للعقار (اختياري)")}</span>
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
            {t(
              "Upload a video clip directly to QafNest's official channel — plays inside QafNest without redirecting guests.",
              "ارفع مقطع فيديو مباشرة إلى قناة قاف نست — يُعرض للضيوف داخل المنصة دون إعادة توجيه."
            )}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-700">
          {error}
        </div>
      )}

      {/* Upload File Button */}
      <div className="flex flex-col sm:flex-row gap-2">
        <label
          className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-xs font-black text-[#4F2396] shadow-sm transition ${
            uploading ? "opacity-70 cursor-not-allowed" : "hover:bg-violet-50 cursor-pointer"
          }`}
        >
          {uploading ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              <span>
                {t("Uploading to QafNest Channel...", "جارٍ رفع الفيديو...")}
              </span>
            </>
          ) : (
            <>
              <Upload size={15} />
              <span>{t("Upload Video File (MP4/MOV)", "رفع ملف فيديو (MP4/MOV)")}</span>
            </>
          )}
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            disabled={uploading}
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
      </div>

      {/* Optional Paste YouTube Link */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Link2 size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={t("Or paste YouTube video link...", "أو الصق رابط فيديو يوتيوب...")}
            className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#4F2396] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={handleAddYoutubeLink}
          disabled={!urlInput.trim() || uploading}
          className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
        >
          {t("Add", "إضافة")}
        </button>
      </div>

      {/* Added Video Previews */}
      {videos.length > 0 && (
        <div className="space-y-2.5 pt-1">
          {videos.map((vidUrl, idx) => {
            const embedUrl = buildYouTubeEmbedUrl(vidUrl);
            return (
              <div
                key={`${vidUrl}-${idx}`}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="aspect-video w-full bg-black">
                  {embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title={`Property Video ${idx + 1}`}
                      className="h-full w-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video src={vidUrl} controls playsInline className="h-full w-full" />
                  )}
                </div>
                <div className="flex items-center justify-between px-3 py-2 bg-slate-50">
                  <span className="truncate text-[11px] font-semibold text-slate-600">
                    {t(`Video Tour #${idx + 1}`, `جولة فيديو #${idx + 1}`)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveVideo(idx)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 size={12} />
                    <span>{t("Remove", "حذف")}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[10.5px] leading-relaxed text-slate-400">
        {t(
          "Powered by YouTube API Services. By uploading a property video, you agree to the ",
          "مدعوم بخدمات YouTube API. برفعك لفيديو العقار فإنك توافق على "
        )}
        <a
          href="https://www.youtube.com/t/terms"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-[#4F2396]"
        >
          {t("YouTube Terms of Service", "شروط خدمة YouTube")}
        </a>
        {t(" and ", " و")}
        <a
          href="https://policies.google.com/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-[#4F2396]"
        >
          {t("Google Privacy Policy", "سياسة خصوصية Google")}
        </a>
        .
      </p>
    </div>
  );
}
