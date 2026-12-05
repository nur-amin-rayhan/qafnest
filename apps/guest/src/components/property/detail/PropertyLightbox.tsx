"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { X, ChevronLeft, ChevronRight, Film, Play } from "lucide-react";
import { buildYouTubeEmbedUrl, getYouTubeThumbnailUrl } from "@qafnest/shared/youtubeService";

type LightboxMediaItem =
  | { kind: "photo"; url: string; photoIndex: number }
  | { kind: "video"; url: string; videoIndex: number };

interface PropertyLightboxProps {
  lightboxIndex: number | null;
  setLightboxIndex: React.Dispatch<React.SetStateAction<number | null>>;
  videoIndex: number | null;
  setVideoIndex: React.Dispatch<React.SetStateAction<number | null>>;
  images: string[];
  videos?: string[];
  title: string;
  anchorLabel: (en: string, ar: string) => string;
}

function LightboxVideoPlayer({ url, playerTitle }: { url: string; playerTitle: string }) {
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

export default function PropertyLightbox({
  lightboxIndex,
  setLightboxIndex,
  videoIndex,
  setVideoIndex,
  images,
  videos,
  title,
  anchorLabel,
}: PropertyLightboxProps) {
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const videoList = useMemo(() => (videos ?? []).filter(Boolean), [videos]);

  const mediaItems = useMemo<LightboxMediaItem[]>(
    () => [
      ...images.map((url, photoIndex) => ({ kind: "photo" as const, url, photoIndex })),
      ...videoList.map((url, idx) => ({ kind: "video" as const, url, videoIndex: idx })),
    ],
    [images, videoList]
  );

  useEffect(() => {
    setFailedThumbs({});
  }, [videos]);

  useEffect(() => {
    if (lightboxIndex === null || mediaItems.length === 0) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxIndex(null);
      if (event.key === "ArrowRight")
        setLightboxIndex((index) => (index === null ? null : (index + 1) % mediaItems.length));
      if (event.key === "ArrowLeft")
        setLightboxIndex((index) =>
          index === null ? null : (index - 1 + mediaItems.length) % mediaItems.length
        );
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mediaItems.length, lightboxIndex, setLightboxIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    thumbRefs.current[lightboxIndex]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [lightboxIndex]);

  useEffect(() => {
    if (videoIndex === null) return;
    const count = videoList.length || 1;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setVideoIndex(null);
      if (event.key === "ArrowRight")
        setVideoIndex((index) => (index === null ? null : (index + 1) % count));
      if (event.key === "ArrowLeft")
        setVideoIndex((index) => (index === null ? null : (index - 1 + count) % count));
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [videoList.length, videoIndex, setVideoIndex]);

  const activeItem = lightboxIndex !== null ? mediaItems[lightboxIndex] : undefined;

  return (
    <>
      {lightboxIndex !== null && activeItem && (
        <div
          className="fixed inset-0 z-[120] flex flex-col bg-[#08070D]/95 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={anchorLabel("Photo & video gallery", "معرض الصور والفيديو")}
        >
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-semibold">
                {lightboxIndex + 1} / {mediaItems.length}
              </span>
              {activeItem.kind === "video" && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white backdrop-blur-md">
                  <Film className="h-3.5 w-3.5 text-[#FF9750]" />
                  <span>{anchorLabel("Video Tour", "جولة فيديو")}</span>
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
              aria-label={anchorLabel("Close gallery", "إغلاق المعرض")}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative my-4 min-h-0 flex-1 flex items-center justify-center">
            {activeItem.kind === "photo" ? (
              <Image
                src={activeItem.url}
                alt={`${title} ${activeItem.photoIndex + 1}`}
                fill
                sizes="100vw"
                className="object-contain"
                priority
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center px-14">
                <LightboxVideoPlayer
                  url={activeItem.url}
                  playerTitle={`${title} — Video Tour ${activeItem.videoIndex + 1}`}
                />
              </div>
            )}
            {mediaItems.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex - 1 + mediaItems.length) % mediaItems.length)
                  }
                  className="absolute left-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/85 cursor-pointer"
                  aria-label={anchorLabel("Previous item", "العنصر السابق")}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIndex((lightboxIndex + 1) % mediaItems.length)}
                  className="absolute right-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/85 cursor-pointer"
                  aria-label={anchorLabel("Next item", "العنصر التالي")}
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
          <div className="flex w-fit max-w-full mx-auto items-center gap-2 overflow-x-auto pb-1 px-2">
            {images.map((image, index) => (
              <button
                key={`${image}-thumb-${index}`}
                ref={(el) => {
                  thumbRefs.current[index] = el;
                }}
                type="button"
                onClick={() => setLightboxIndex(index)}
                className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer transition ${
                  index === lightboxIndex ? "border-violet-400" : "border-transparent opacity-60 hover:opacity-90"
                }`}
                aria-label={`${anchorLabel("Show photo", "عرض الصورة")} ${index + 1}`}
              >
                <Image src={image} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
            {videoList.length > 0 && (
              <>
                {images.length > 0 && (
                  <div className="mx-1 h-10 w-px shrink-0 bg-white/20" aria-hidden="true" />
                )}
                {videoList.map((vid, vIdx) => {
                  const mediaIdx = images.length + vIdx;
                  const ytThumb = getYouTubeThumbnailUrl(vid);
                  const usingYtThumb = Boolean(ytThumb && !failedThumbs[vid]);
                  const poster = usingYtThumb ? ytThumb! : images[0] || "";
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
                          ? `${anchorLabel("Watch video", "مشاهدة الفيديو")} ${vIdx + 1}`
                          : anchorLabel("Watch video tour", "مشاهدة جولة الفيديو")
                      }
                    >
                      {poster && (
                        <Image
                          src={poster}
                          alt=""
                          fill
                          unoptimized={usingYtThumb}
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
                        {videoList.length > 1
                          ? `${anchorLabel("Video", "فيديو")} ${vIdx + 1}`
                          : anchorLabel("Video", "فيديو")}
                      </span>
                    </button>
                  );
                })}
              </>
            )}
          </div>
        </div>
      )}

      {videoIndex !== null && videoList[videoIndex] && (
        <div
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#08070D]/95 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={anchorLabel("Property videos", "فيديوهات العقار")}
        >
          <div className="mb-3 flex w-full max-w-5xl items-center justify-between text-white">
            <span className="text-sm font-semibold">
              {videoIndex + 1} / {videoList.length}
            </span>
            <button
              type="button"
              onClick={() => setVideoIndex(null)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
              aria-label={anchorLabel("Close video", "إغلاق الفيديو")}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <LightboxVideoPlayer
            url={videoList[videoIndex]}
            playerTitle={`${title} — Video Tour ${videoIndex + 1}`}
          />
          {videoList.length > 1 && (
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() =>
                  setVideoIndex((videoIndex - 1 + videoList.length) % videoList.length)
                }
                className="rounded-lg bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/20 cursor-pointer"
              >
                {anchorLabel("Previous", "السابق")}
              </button>
              <button
                type="button"
                onClick={() => setVideoIndex((videoIndex + 1) % videoList.length)}
                className="rounded-lg bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/20 cursor-pointer"
              >
                {anchorLabel("Next", "التالي")}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

