"use client";

import { useEffect, useRef, useState } from "react";
import { cn, getImageUrl } from "@/lib/utils";

export default function VideoPlaylist({
  videos,
  activeId,
  onSelect,
  direction = "vertical",
  autoScroll = true,
}) {
  const listRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const activeRef = useRef(null);

  useEffect(() => {
    if (activeRef.current) {
      activeRef.current.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [activeId]);

  useEffect(() => {
    if (!autoScroll || paused || direction !== "vertical") return;
    const el = listRef.current;
    if (!el) return;

    const interval = setInterval(() => {
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        el.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ top: 42, behavior: "smooth" });
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [autoScroll, paused, direction]);

  if (!videos?.length) return null;

  const isHorizontal = direction === "horizontal";

  return (
    <div
      ref={listRef}
      className={cn(
        "overflow-auto scrollbar-hide",
        isHorizontal
          ? "flex gap-3 pb-2 snap-x snap-mandatory"
          : "space-y-2 max-h-[500px] pr-1",
        !paused && autoScroll && !isHorizontal && "hover:[scroll-behavior:smooth]"
      )}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {videos.map((video) => {
        const isActive = activeId === (video._id || video.slug || video.videoUrl);
        const thumb =
          video.thumbnail ||
          video.heroImage?.cloudinary_secure_url ||
          video.og_image ||
          getImageUrl(video) ||
          `https://i.ytimg.com/vi/${extractYouTubeId(video.videoUrl)}/mqdefault.jpg`;

        return (
          <button
            key={video._id || video.slug || video.videoUrl}
            ref={isActive ? activeRef : null}
            onClick={() => onSelect(video)}
            className={cn(
              "flex gap-3 text-left w-full rounded-lg transition-all duration-200 group",
              isHorizontal
                ? "snap-start shrink-0 w-44 flex-col"
                : "p-2 hover:bg-soft",
              isActive && !isHorizontal && "bg-accent/5 ring-1 ring-accent/20"
            )}
          >
            <div className={cn("relative shrink-0 overflow-hidden rounded", isHorizontal ? "w-full aspect-video" : "w-24 aspect-video")}>
              <img
                src={thumb}
                alt={video.title || ""}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                <svg className={cn("text-white opacity-0 group-hover:opacity-100 transition-opacity", isHorizontal ? "w-8 h-8" : "w-6 h-6")} fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
              {isActive && (
                <div className="absolute top-1 left-1 bg-accent text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                  Now Playing
                </div>
              )}
            </div>
            <div className={cn("min-w-0", isHorizontal && "px-0.5")}>
              <p className={cn("font-bold text-ink leading-snug group-hover:text-accent transition-colors line-clamp-2", isHorizontal ? "text-xs mt-1" : "text-sm")}>
                {video.title}
              </p>
              {video.duration && (
                <p className="text-[11px] text-muted font-medium mt-0.5">{video.duration}</p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}

function extractYouTubeId(url) {
  if (!url) return "";
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match?.[1] || "";
}
