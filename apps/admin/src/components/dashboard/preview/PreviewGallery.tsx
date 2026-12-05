"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Film, Image as ImageIcon, Maximize2, Play, X } from "lucide-react";
import { buildYouTubeEmbedUrl, getYouTubeThumbnailUrl } from "@qafnest/shared/youtubeService";

type PreviewMediaItem =
  | { kind: "photo"; url: string; photoIndex: number }
  | { kind: "video"; url: string; videoIndex: number };

interface PreviewGalleryProps {
  images: string[];
  videos?: string[];
  title: string;
  lightboxIndex: number | null;
  setLightboxIndex: React.Dispatch<React.SetStateAction<number | null>>;
  videoIndex: number | null;
  setVideoIndex: React.Dispatch<React.SetStateAction<number | null>>;
  t: (ar: string, en: string) => string;
}

function PreviewVideoPlayer({ url, playerTitle }: { url: string; playerTitle: string }) {
  const ytEmbed = buildYouTubeEmbedUrl(url);
  if (ytEmbed) {
    return (
      <div className="aspect-video w-full max-w-5xl overflow-hidden rounded-2xl bg-black shadow-2xl">
        <iframe
          key={url}
          src={`${ytEmbed}&autoplay=1`}
          title={playerTitle}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <video
      key={url}
      src={url}
      controls
      autoPlay
      playsInline
      className="max-h-[78vh] w-full max-w-5xl rounded-2xl bg-black"
    />
  );
}

export function PreviewGallery({
  images,
  videos,
  title,
  lightboxIndex,
  setLightboxIndex,
  videoIndex,
  setVideoIndex,
  t,
}: PreviewGalleryProps) {
  const [videoThumbError, setVideoThumbError] = useState(false);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const videoList = useMemo(() => (videos ?? []).filter(Boolean), [videos]);
  const hasVideos = videoList.length > 0;

  const mediaItems = useMemo<PreviewMediaItem[]>(
    () => [
      ...images.map((url, photoIndex) => ({ kind: "photo" as const, url, photoIndex })),
      ...videoList.map((url, idx) => ({ kind: "video" as const, url, videoIndex: idx })),
    ],
    [images, videoList]
  );

  useEffect(() => {
    setVideoThumbError(false);
    setFailedThumbs({});
  }, [videos]);

  // Keyboard navigation for photo & video lightboxes
  useEffect(() => {
    if (lightboxIndex === null && videoIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (videoIndex !== null) setVideoIndex(null);
        else if (lightboxIndex !== null) setLightboxIndex(null);
      }
      if (lightboxIndex !== null && mediaItems.length > 1) {
        if (e.key === "ArrowRight") {
          setLightboxIndex((idx) => (idx === null ? null : (idx + 1) % mediaItems.length));
        }
        if (e.key === "ArrowLeft") {
          setLightboxIndex((idx) => (idx === null ? null : (idx - 1 + mediaItems.length) % mediaItems.length));
        }
      } else if (videoIndex !== null && videoList.length > 1) {
        if (e.key === "ArrowRight") {
          setVideoIndex((idx) => (idx === null ? null : (idx + 1) % videoList.length));
        }
        if (e.key === "ArrowLeft") {
          setVideoIndex((idx) => (idx === null ? null : (idx - 1 + videoList.length) % videoList.length));
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mediaItems.length, videoList.length, lightboxIndex, videoIndex, setLightboxIndex, setVideoIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    thumbRefs.current[lightboxIndex]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [lightboxIndex]);

  const activeItem = lightboxIndex !== null ? mediaItems[lightboxIndex] : undefined;

  const maxExtraPhotos = hasVideos ? 3 : 4;
  const extraImages = images.slice(1, 1 + maxExtraPhotos);
  const totalRightTiles = (hasVideos ? 1 : 0) + extraImages.length;
  const hasRightPanel = totalRightTiles > 0;
  const remainingPhotosCount = Math.max(0, images.length - (1 + extraImages.length));

  const gridTemplateClass = hasRightPanel ? "md:grid-cols-[1.15fr_1fr]" : "md:grid-cols-1";
  const rightGridClass =
    totalRightTiles === 1
      ? "grid-cols-1 grid-rows-1"
      : totalRightTiles === 2
      ? "grid-cols-1 grid-rows-2"
      : "grid-cols-2 grid-rows-2";

  const ytThumb = hasVideos ? getYouTubeThumbnailUrl(videoList[0]) : null;
  const usingYtThumb = Boolean(ytThumb && !videoThumbError);
  const videoPoster = usingYtThumb ? ytThumb! : images[1] || images[0] || "";

  if (images.length === 0 && !hasVideos) {
    return (
      <section aria-label={t("صور العقار", "Property photos")} className="relative mt-6">
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 py-16 text-center">
          <ImageIcon className="w-10 h-10 text-slate-400 dark:text-slate-500 stroke-[1.5]" />
          <p className="mt-2 text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
            {t("لم يتم رفع صور لهذا العقار بعد", "No photos uploaded for this property yet")}
          </p>
        </div>
      </section>
    );
  }

  return (
    <>
      {/* Hero Photo & Video Tour Bento Grid (Mirrored 1:1 with Guest PropertyGallery) */}
      <section aria-label={t("صور وفيديوهات العقار", "Property photos and videos")} className="relative mt-6">
        {images.length === 0 && hasVideos ? (
          <div className="overflow-hidden rounded-3xl border border-violet-200/70 bg-violet-50/30 p-1.5 shadow-[0_12px_40px_rgba(109,40,217,0.08)] dark:border-violet-500/20 dark:bg-[#12101a]">
            <button
              type="button"
              onClick={() => setVideoIndex(0)}
              className="group relative aspect-video w-full max-h-[460px] overflow-hidden rounded-2xl bg-[#120d1d] text-left cursor-pointer"
              aria-label={t("مشاهدة جولة الفيديو للعقار", "Watch property video tour")}
            >
              {videoPoster && (
                <Image
                  src={videoPoster}
                  alt={t(`${title} جولة فيديو`, `${title} video tour`)}
                  fill
                  unoptimized
                  sizes="100vw"
                  onError={() => setVideoThumbError(true)}
                  className="object-cover transition duration-500 group-hover:scale-[1.03] brightness-[0.82]"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/20" />
              <div className="absolute top-4 left-4 rtl:left-auto rtl:right-4 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white backdrop-blur-md">
                <Film className="h-3.5 w-3.5 text-[#FF9750]" />
                <span>{t(`جولة فيديو (${videoList.length})`, videoList.length > 1 ? `Video Tour (${videoList.length})` : "Video Tour")}</span>
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-[#4F2396] shadow-2xl ring-4 ring-white/25 transition duration-300 group-hover:scale-110 group-hover:bg-[#FF9750] group-hover:text-white">
                  <Play className="h-7 w-7 fill-current translate-x-0.5" />
                </span>
              </div>
            </button>
          </div>
        ) : (
          <div
            className={`grid gap-2.5 overflow-hidden rounded-3xl border border-violet-200/70 bg-violet-50/30 p-1.5 shadow-[0_12px_40px_rgba(109,40,217,0.08)] dark:border-violet-500/20 dark:bg-[#12101a] ${gridTemplateClass}`}
          >
            {/* Main Featured Photo */}
            <div className="group relative aspect-[4/3] min-h-[260px] overflow-hidden rounded-2xl bg-gray-100 md:aspect-auto md:min-h-[450px] lg:min-h-[480px]">
              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                className="relative h-full w-full text-start cursor-pointer"
                aria-label={t("عرض الصورة الرئيسية", "Open main photo")}
              >
                <Image
                  src={images[0]}
                  alt={title}
                  fill
                  priority
                  unoptimized
                  sizes={hasRightPanel ? "(max-width: 768px) 100vw, 55vw" : "100vw"}
                  className="object-cover transition duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-80" />
              </button>

              {/* Bottom-Left Overlay Action Pills (SHOW ALL PHOTOS / WATCH VIDEO TOUR) */}
              <div className="absolute bottom-4 left-4 rtl:left-auto rtl:right-4 z-10 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(0)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-black/70 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg backdrop-blur-md transition hover:bg-violet-700 hover:border-violet-400 cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5 text-violet-300" />
                  <span>
                    {images.length === 1
                      ? t("عرض الصورة", "View photo")
                      : t(`عرض كل الصور (${images.length})`, `Show all photos (${images.length})`)}
                  </span>
                </button>
                {hasVideos && (
                  <button
                    type="button"
                    onClick={() => setVideoIndex(0)}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-black/70 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg backdrop-blur-md transition hover:bg-violet-700 hover:border-violet-400 cursor-pointer"
                  >
                    <span aria-hidden="true" className="flex h-4 w-4 items-center justify-center rounded-full bg-white text-gray-900">
                      <Play className="h-2.5 w-2.5 fill-current translate-x-[0.5px]" />
                    </span>
                    <span>
                      {videoList.length > 1
                        ? t(`عرض الفيديوهات (${videoList.length})`, `Show all videos (${videoList.length})`)
                        : t("مشاهدة جولة الفيديو", "Watch video tour")}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {hasRightPanel && (
              <div className={`hidden h-full gap-2.5 md:grid ${rightGridClass}`}>
                {hasVideos && (
                  <button
                    type="button"
                    onClick={() => setVideoIndex(0)}
                    className={`group relative h-full min-h-[215px] overflow-hidden rounded-2xl bg-[#120d1d] text-start cursor-pointer ring-1 ring-inset ring-white/10 ${
                      totalRightTiles === 3 ? "col-span-2" : ""
                    }`}
                    aria-label={t("مشاهدة جولة الفيديو للعقار", "Watch property video tour")}
                  >
                    {videoPoster && (
                      <Image
                        src={videoPoster}
                        alt={t(`${title} جولة فيديو`, `${title} video tour`)}
                        fill
                        unoptimized
                        sizes="(max-width: 1024px) 50vw, 30vw"
                        onError={() => setVideoThumbError(true)}
                        className="object-cover transition duration-500 group-hover:scale-[1.05] brightness-[0.82] group-hover:brightness-90"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/20" />

                    <div className="absolute top-3 left-3 rtl:left-auto rtl:right-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-md">
                      <Film className="h-3 w-3 text-[#FF9750]" />
                      <span>
                        {videoList.length > 1
                          ? t(`جولة فيديو (${videoList.length})`, `Video Tour (${videoList.length})`)
                          : t("جولة فيديو", "Video Tour")}
                      </span>
                    </div>

                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="flex h-13 w-13 items-center justify-center rounded-full bg-white/95 text-[#4F2396] shadow-2xl ring-4 ring-white/25 transition duration-300 group-hover:scale-110 group-hover:bg-[#FF9750] group-hover:text-white">
                        <Play className="h-5 w-5 fill-current translate-x-0.5" />
                      </span>
                    </div>

                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2 text-white">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold tracking-wide">
                          {t("شاهد جولة العقار", "Watch property tour")}
                        </p>
                        <p className="truncate text-[10px] font-medium text-white/75">
                          {t("فيديو عالي الدقة • داخل التطبيق", "HD Video • In-app player")}
                        </p>
                      </div>
                    </div>
                  </button>
                )}

                {extraImages.map((img, index) => {
                  const targetIdx = index + 1;
                  const isSpanFullRow = !hasVideos && totalRightTiles === 3 && index === 0;
                  const isLastVisiblePhoto = index === extraImages.length - 1;
                  return (
                    <button
                      type="button"
                      key={`${img}-${index}`}
                      onClick={() => setLightboxIndex(targetIdx)}
                      className={`group relative h-full w-full min-h-[215px] overflow-hidden rounded-2xl bg-gray-100 cursor-pointer ${
                        isSpanFullRow ? "col-span-2" : ""
                      }`}
                      aria-label={`${t("عرض الصورة", "Open photo")} ${targetIdx + 1}`}
                    >
                      <Image
                        src={img}
                        alt={`${title} ${targetIdx + 1}`}
                        fill
                        unoptimized
                        sizes="(max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition duration-500 group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-0 bg-black/0 transition group-hover:bg-black/10" />
                      {isLastVisiblePhoto && remainingPhotosCount > 0 && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-base font-extrabold text-white backdrop-blur-[2px]">
                          +{remainingPhotosCount} {t("صور", "photos")}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Full Lightbox Modal (Mirrored 1:1 with Guest PropertyLightbox, portaled above Admin sidebar) */}
      {typeof document !== "undefined" &&
        lightboxIndex !== null &&
        activeItem &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex flex-col bg-[#08070D]/95 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label={t("معرض الصور والفيديو", "Photo & video gallery")}
          >
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <span className="text-sm font-semibold">
                  {lightboxIndex + 1} / {mediaItems.length}
                </span>
                {activeItem.kind === "video" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white backdrop-blur-md">
                    <Film className="h-3.5 w-3.5 text-[#FF9750]" />
                    <span>{t("جولة فيديو", "Video Tour")}</span>
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
                aria-label={t("إغلاق المعرض", "Close gallery")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative my-4 min-h-0 flex-1 flex items-center justify-center">
              {activeItem.kind === "photo" ? (
                <div className="relative h-full w-full">
                  <Image
                    src={activeItem.url}
                    alt={`${title} ${activeItem.photoIndex + 1}`}
                    fill
                    unoptimized
                    sizes="100vw"
                    className="object-contain"
                    priority
                  />
                </div>
              ) : (
                <div className="flex h-full w-full items-center justify-center px-14">
                  <PreviewVideoPlayer
                    url={activeItem.url}
                    playerTitle={`${title} — Video Tour ${activeItem.videoIndex + 1}`}
                  />
                </div>
              )}

              {mediaItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex((lightboxIndex - 1 + mediaItems.length) % mediaItems.length)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/90 transition cursor-pointer z-20"
                    aria-label={t("العنصر السابق", "Previous item")}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex((lightboxIndex + 1) % mediaItems.length)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/90 transition cursor-pointer z-20"
                    aria-label={t("العنصر التالي", "Next item")}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            <div className="flex w-fit max-w-full mx-auto items-center gap-2 overflow-x-auto pb-1 px-2">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  ref={(el) => {
                    thumbRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer transition ${
                    idx === lightboxIndex ? "border-violet-400" : "border-transparent opacity-60 hover:opacity-90"
                  }`}
                  aria-label={`${t("عرض الصورة", "Show photo")} ${idx + 1}`}
                >
                  <Image src={img} alt="" fill unoptimized sizes="80px" className="object-cover" />
                </button>
              ))}
              {videoList.length > 0 && (
                <>
                  {images.length > 0 && (
                    <div className="mx-1 h-10 w-px shrink-0 bg-white/20" aria-hidden="true" />
                  )}
                  {videoList.map((vid, vIdx) => {
                    const mediaIdx = images.length + vIdx;
                    const thumbYt = getYouTubeThumbnailUrl(vid);
                    const usingThumbYt = Boolean(thumbYt && !failedThumbs[vid]);
                    const poster = usingThumbYt ? thumbYt! : images[0] || "";
                    const isActive = mediaIdx === lightboxIndex;
                    return (
                      <button
                        key={`video-thumb-${vid}-${vIdx}`}
                        ref={(el) => {
                          thumbRefs.current[mediaIdx] = el;
                        }}
                        type="button"
                        onClick={() => setLightboxIndex(mediaIdx)}
                        className={`group relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer transition bg-[#120d1d] ${
                          isActive
                            ? "border-[#FF9750] ring-2 ring-[#FF9750]/40"
                            : "border-white/20 opacity-80 hover:opacity-100"
                        }`}
                        aria-label={
                          videoList.length > 1
                            ? `${t("مشاهدة الفيديو", "Watch video")} ${vIdx + 1}`
                            : t("مشاهدة جولة الفيديو", "Watch video tour")
                        }
                      >
                        {poster && (
                          <Image
                            src={poster}
                            alt=""
                            fill
                            unoptimized
                            sizes="96px"
                            onError={() => setFailedThumbs((prev) => ({ ...prev, [vid]: true }))}
                            className="object-cover brightness-75 transition group-hover:brightness-90"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                        <span className="absolute inset-0 flex items-center justify-center pb-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-[#4F2396] shadow-md transition group-hover:scale-110">
                            <Play className="h-3 w-3 fill-current translate-x-[0.5px]" />
                          </span>
                        </span>
                        <span className="absolute bottom-0.5 inset-x-1 truncate text-center text-[9px] font-extrabold uppercase tracking-wider text-white">
                          {videoList.length > 1 ? `${t("فيديو", "Video")} ${vIdx + 1}` : t("فيديو", "Video")}
                        </span>
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* Full Video Lightbox Modal (Mirrored 1:1 with Guest PropertyLightbox, portaled above Admin sidebar) */}
      {typeof document !== "undefined" &&
        videoIndex !== null &&
        videoList[videoIndex] &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#08070D]/95 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label={t("فيديوهات العقار", "Property videos")}
          >
            <div className="mb-3 flex w-full max-w-5xl items-center justify-between text-white">
              <span className="text-sm font-semibold">
                {videoIndex + 1} / {videoList.length}
              </span>
              <button
                type="button"
                onClick={() => setVideoIndex(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
                aria-label={t("إغلاق الفيديو", "Close video")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <PreviewVideoPlayer
              url={videoList[videoIndex]}
              playerTitle={`${title} — Video Tour ${videoIndex + 1}`}
            />
            {videoList.length > 1 && (
              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setVideoIndex((videoIndex - 1 + videoList.length) % videoList.length)}
                  className="rounded-lg bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/20 cursor-pointer"
                >
                  {t("السابق", "Previous")}
                </button>
                <button
                  type="button"
                  onClick={() => setVideoIndex((videoIndex + 1) % videoList.length)}
                  className="rounded-lg bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/20 cursor-pointer"
                >
                  {t("التالي", "Next")}
                </button>
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}

