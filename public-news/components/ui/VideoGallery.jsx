"use client";

import { useState } from "react";
import VideoPlayer from "./VideoPlayer";
import VideoPlaylist from "./VideoPlaylist";
import { cn } from "@/lib/utils";

export default function VideoGallery({ videos = [], title = "Videos" }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = videos[activeIndex] || null;

  const handleNext = () => {
    if (activeIndex < videos.length - 1) setActiveIndex(activeIndex + 1);
    else setActiveIndex(0);
  };

  const handlePrev = () => {
    if (activeIndex > 0) setActiveIndex(activeIndex - 1);
    else setActiveIndex(videos.length - 1);
  };

  const handleSelect = (video) => {
    const idx = videos.findIndex(
      (v) => (v._id || v.slug || v.videoUrl) === (video._id || video.slug || video.videoUrl)
    );
    if (idx >= 0) setActiveIndex(idx);
  };

  if (!videos.length) return null;

  return (
    <section>
      {title && (
        <div className="flex items-center gap-2.5 border-b-2 border-ink pb-2.5 mb-4">
          <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
          <h2 className="font-serif text-xl m-0 flex items-center gap-2">
            <svg className="w-5 h-5 text-accent" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
            {title}
          </h2>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 lg:gap-6">
        <div className="min-w-0">
          <VideoPlayer
            video={active}
            onEnded={handleNext}
            onNext={handleNext}
            onPrev={handlePrev}
          />
          <div className="flex items-center justify-between mt-3">
            <p className="text-xs text-muted">
              {activeIndex + 1} of {videos.length}
            </p>
            <div className="flex gap-1.5">
              {videos.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveIndex(i)}
                  className={cn(
                    "w-2 h-2 rounded-full transition-all duration-300",
                    i === activeIndex
                      ? "bg-accent w-5"
                      : "bg-line hover:bg-muted/50"
                  )}
                  aria-label={`Go to video ${i + 1}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="lg:border-l border-line lg:pl-4">
          <p className="text-xs font-bold text-muted uppercase tracking-wider mb-2">
            Up Next
          </p>
          <VideoPlaylist
            videos={videos}
            activeId={active?._id || active?.slug || active?.videoUrl}
            onSelect={handleSelect}
            direction="vertical"
            autoScroll={false}
          />
          <div className="mt-4 lg:hidden">
            <p className="text-xs font-bold text-muted uppercase tracking-wider mb-2">
              Browse Videos
            </p>
            <VideoPlaylist
              videos={videos}
              activeId={active?._id || active?.slug || active?.videoUrl}
              onSelect={handleSelect}
              direction="horizontal"
              autoScroll={false}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
