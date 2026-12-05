"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Film, Maximize2, Play } from "lucide-react";
import { getYouTubeThumbnailUrl } from "@qafnest/shared/youtubeService";

interface PropertyGalleryProps {
  images: string[];
  title: string;
  videos?: string[];
  onOpenLightbox: (index: number) => void;
  onOpenVideo: (index: number) => void;
  anchorLabel: (en: string, ar: string) => string;
}

export default function PropertyGallery({
  images,
  title,
  videos,
  onOpenLightbox,
  onOpenVideo,
  anchorLabel,
}: PropertyGalleryProps) {
  const [videoThumbError, setVideoThumbError] = useState(false);

  useEffect(() => {
    setVideoThumbError(false);
  }, [videos]);

  const videoList = videos?.filter(Boolean) ?? [];
  const hasVideos = videoList.length > 0;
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
  const videoPoster = usingYtThumb ? ytThumb! : images[1] || images[0];

  return (
    <section aria-label={anchorLabel("Property photos", "صور العقار")} className="relative mt-6">
      <div
        className={`grid gap-2.5 overflow-hidden rounded-3xl border border-violet-200/70 bg-violet-50/30 p-1.5 shadow-[0_12px_40px_rgba(109,40,217,0.08)] dark:border-violet-500/20 dark:bg-[#12101a] ${gridTemplateClass}`}
      >
        <div className="group relative aspect-[4/3] min-h-[260px] overflow-hidden rounded-2xl bg-gray-100 md:aspect-auto md:min-h-[450px] lg:min-h-[480px]">
          <button
            type="button"
            onClick={() => onOpenLightbox(0)}
            className="relative h-full w-full text-left cursor-pointer"
            aria-label={anchorLabel("Open main photo", "عرض الصورة الرئيسية")}
          >
            <Image
              src={images[0]}
              alt={title}
              fill
              priority
              sizes={hasRightPanel ? "(max-width: 768px) 100vw, 55vw" : "100vw"}
              className="object-cover transition duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-80" />
          </button>

          {/* Bottom-Left Overlay Action Pills (SHOW ALL PHOTOS / SHOW ALL VIDEOS) */}
          <div className="absolute bottom-4 left-4 rtl:left-auto rtl:right-4 z-10 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenLightbox(0)}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-black/70 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg backdrop-blur-md transition hover:bg-violet-700 hover:border-violet-400 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5 text-violet-300" />
              {anchorLabel(
                images.length === 1 ? "View photo" : `Show all photos (${images.length})`,
                images.length === 1 ? "عرض الصورة" : `عرض كل الصور (${images.length})`
              )}
            </button>
            {hasVideos ? (
              <button
                type="button"
                onClick={() => onOpenVideo(0)}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-black/70 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg backdrop-blur-md transition hover:bg-violet-700 hover:border-violet-400 cursor-pointer"
              >
                <span aria-hidden="true" className="flex h-4 w-4 items-center justify-center rounded-full bg-white text-gray-900">
                  <Play className="h-2.5 w-2.5 fill-current translate-x-[0.5px]" />
                </span>
                {anchorLabel(
                  videoList.length > 1 ? `Show all videos (${videoList.length})` : "Watch video tour",
                  `عرض الفيديوهات (${videoList.length})`
                )}
              </button>
            ) : null}
          </div>
        </div>

        {hasRightPanel && (
          <div className={`hidden h-full gap-2.5 md:grid ${rightGridClass}`}>
            {hasVideos && videoPoster && (
              <button
                type="button"
                onClick={() => onOpenVideo(0)}
                className={`group relative h-full min-h-[215px] overflow-hidden rounded-2xl bg-[#120d1d] text-left cursor-pointer ring-1 ring-inset ring-white/10 ${
                  totalRightTiles === 3 ? "col-span-2" : ""
                }`}
                aria-label={anchorLabel("Watch property video tour", "مشاهدة جولة الفيديو للعقار")}
              >
                <Image
                  src={videoPoster}
                  alt={anchorLabel(`${title} video tour`, `${title} جولة فيديو`)}
                  fill
                  unoptimized={usingYtThumb}
                  sizes="(max-width: 1024px) 50vw, 30vw"
                  onError={() => setVideoThumbError(true)}
                  className="object-cover transition duration-500 group-hover:scale-[1.05] brightness-[0.82] group-hover:brightness-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/20" />

                <div className="absolute top-3 left-3 rtl:left-auto rtl:right-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-md">
                  <Film className="h-3 w-3 text-[#FF9750]" />
                  <span>
                    {anchorLabel(
                      videoList.length > 1 ? `Video Tour (${videoList.length})` : "Video Tour",
                      videoList.length > 1 ? `جولة فيديو (${videoList.length})` : "جولة فيديو"
                    )}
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
                      {anchorLabel("Watch property tour", "شاهد جولة العقار")}
                    </p>
                    <p className="truncate text-[10px] font-medium text-white/75">
                      {anchorLabel("HD Video • In-app player", "فيديو عالي الدقة • داخل التطبيق")}
                    </p>
                  </div>
                </div>
              </button>
            )}

            {extraImages.map((image, idx) => {
              const targetIdx = idx + 1;
              const isSpanFullRow = !hasVideos && totalRightTiles === 3 && idx === 0;
              const isLastVisiblePhoto = idx === extraImages.length - 1;
              return (
                <button
                  type="button"
                  key={`${image}-${idx}`}
                  onClick={() => onOpenLightbox(targetIdx)}
                  className={`group relative h-full min-h-[215px] overflow-hidden rounded-2xl bg-gray-100 cursor-pointer ${
                    isSpanFullRow ? "col-span-2" : ""
                  }`}
                  aria-label={`${anchorLabel("Open photo", "عرض الصورة")} ${targetIdx + 1}`}
                >
                  <Image
                    src={image}
                    alt={`${title} ${targetIdx + 1}`}
                    fill
                    sizes="(max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition duration-500 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-black/0 transition group-hover:bg-black/10" />
                  {isLastVisiblePhoto && remainingPhotosCount > 0 && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-base font-extrabold text-white backdrop-blur-[2px]">
                      +{remainingPhotosCount} {anchorLabel("photos", "صور")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

