"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { getItemHref, getImageUrl } from "@/lib/utils";

function extractYouTubeId(url) {
  if (!url) return "";
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match?.[1] || "";
}

function SlideCard({ item, isVideo, active }) {
  const image = item.thumbnail || getImageUrl(item) ||
    (isVideo && item.videoUrl
      ? `https://i.ytimg.com/vi/${extractYouTubeId(item.videoUrl)}/hqdefault.jpg`
      : "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1200&q=80");

  return (
    <div className="relative w-full h-full overflow-hidden rounded-lg">
      <img
        src={image}
        alt={item.title || ""}
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        loading="lazy"
        onError={(e) => { if (!e.target.dataset.fallback) { e.target.dataset.fallback = "1"; e.target.src = getImageUrl({}); } }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
      {isVideo && (
        <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-accent text-white text-[10px] font-bold px-2 py-1 rounded-full">
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
          Video
        </div>
      )}
      <div className="absolute bottom-0 left-0 right-0 p-4">
        {item.category?.name && (
          <p className="text-accent text-[10px] font-black uppercase tracking-wider mb-1">
            {item.category.name}
          </p>
        )}
        <h3 className="text-white font-bold text-sm leading-snug line-clamp-2">
          {item.title}
        </h3>
        {(item.summary || item.excerpt) && (
          <p className="text-white/70 text-xs mt-1 line-clamp-2 leading-relaxed">
            {item.summary || item.excerpt}
          </p>
        )}
      </div>
    </div>
  );
}

function buildSlides(items = [], videos = []) {
  const imageItems = items.filter((i) => !i.videoUrl && !i.youtubeUrl);
  const videoItems = videos.filter((v) => v.videoUrl || v.youtubeUrl);
  const slides = [];
  let imgIdx = 0;
  let vidIdx = 0;
  while (imgIdx < imageItems.length || vidIdx < videoItems.length) {
    for (let i = 0; i < 3 && imgIdx < imageItems.length; i++) {
      slides.push({ item: imageItems[imgIdx++], isVideo: false });
    }
    if (vidIdx < videoItems.length) {
      slides.push({ item: videoItems[vidIdx++], isVideo: true });
    }
    if (imgIdx >= imageItems.length && vidIdx >= videoItems.length) break;
    if (imgIdx >= imageItems.length) {
      slides.push({ item: videoItems[vidIdx++], isVideo: true });
    }
  }
  return slides;
}

function HorizontalSlider({ slides, current, onSelect, paused }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current.children[current];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
  }, [current]);

  return (
    <div className="relative overflow-hidden rounded-xl bg-ink h-full">
      <div
        ref={containerRef}
        className="flex h-full overflow-x-auto snap-x snap-mandatory scrollbar-hide"
        style={{ scrollSnapType: "x mandatory" }}
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            className="snap-start shrink-0 w-full h-full group cursor-pointer"
            onClick={() => onSelect(i)}
          >
            <SlideCard item={slide.item} isVideo={slide.isVideo} active={i === current} />
          </div>
        ))}
      </div>
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
        {slides.slice(0, Math.min(slides.length, 8)).map((_, i) => (
          <button
            key={i}
            onClick={() => onSelect(i)}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === current ? "w-6 bg-white" : "w-1.5 bg-white/40 hover:bg-white/60"
            }`}
            aria-label={`Go to slide ${i + 1}`}
          />
        ))}
        {slides.length > 8 && (
          <span className="text-white/60 text-[10px] font-bold self-center ml-1">
            +{slides.length - 8}
          </span>
        )}
      </div>
    </div>
  );
}

function VerticalSlider({ slides, current, onSelect, paused }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current.children[current];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [current]);

  return (
    <div
      ref={containerRef}
      className="h-full overflow-y-auto snap-y snap-mandatory scrollbar-hide rounded-xl"
      style={{ scrollSnapType: "y mandatory" }}
    >
      {slides.map((slide, i) => (
        <div
          key={i}
          className="snap-start h-full group cursor-pointer"
          onClick={() => onSelect(i)}
        >
          <SlideCard item={slide.item} isVideo={slide.isVideo} active={i === current} />
        </div>
      ))}
    </div>
  );
}

const SWIPE_THRESHOLD = 50;

export default function DualSlider({ items = [], videos = [], title = "Featured Stories" }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const intervalRef = useRef(null);
  const slides = useRef([]);
  const touchStartX = useRef(null);

  slides.current = buildSlides(items, videos);

  const goTo = useCallback((index) => {
    if (slides.current.length === 0) return;
    setCurrent(((index % slides.current.length) + slides.current.length) % slides.current.length);
  }, []);

  const advance = useCallback(() => {
    if (slides.current.length === 0) return;
    setCurrent((prev) => (prev + 1) % slides.current.length);
  }, []);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    touchStartX.current = null;
    if (Math.abs(diff) < SWIPE_THRESHOLD) return;
    if (diff > 0) advance();
    else goTo(current - 1);
  };

  useEffect(() => {
    if (paused || slides.current.length <= 1) return;
    intervalRef.current = setInterval(advance, 4000);
    return () => clearInterval(intervalRef.current);
  }, [paused, advance]);

  useEffect(() => {
    setCurrent(0);
  }, [items.length, videos.length]);

  if (slides.current.length === 0) return null;

  const slide = slides.current[current];
  const isVideo = slide?.isVideo;

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {title && (
        <div className="flex items-center gap-2.5 border-b-2 border-ink pb-2.5 mb-4">
          <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
          <h2 className="font-serif text-xl m-0 flex items-center gap-2">
            <svg className="w-5 h-5 text-accent" fill="currentColor" viewBox="0 0 24 24">
              <path d="M4 4v16h16V4H4zm14 14H6V6h12v12z" />
            </svg>
            {title}
          </h2>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-[1.8fr_1fr] gap-3 h-[420px] md:h-[480px]">
        <div className="relative rounded-xl overflow-hidden bg-ink">
          {isVideo && slide.item.videoUrl ? (
            <div className="w-full h-full relative">
              {(() => {
                const ytId = extractYouTubeId(slide.item.videoUrl);
                if (ytId) {
                  return (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`}
                      title={slide.item.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  );
                }
                return (
                  <video src={slide.item.videoUrl} controls autoPlay className="w-full h-full object-cover" />
                );
              })()}
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
                <h3 className="text-white font-bold text-lg leading-snug">{slide.item.title}</h3>
                {slide.item.summary && (
                  <p className="text-white/70 text-sm mt-1 line-clamp-2">{slide.item.summary}</p>
                )}
              </div>
              <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-accent text-white text-xs font-bold px-2.5 py-1 rounded-full">
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Now Playing
              </div>
            </div>
          ) : (
            <Link href={getItemHref(slide.item)} className="block w-full h-full group">
              <SlideCard item={slide.item} isVideo={false} active={true} />
            </Link>
          )}
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
            {slides.current.slice(0, Math.min(slides.current.length, 8)).map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === current ? "w-6 bg-white" : "w-1.5 bg-white/40 hover:bg-white/60"
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="hidden md:block h-full">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] font-bold text-muted uppercase tracking-wider">
              Up Next
            </p>
            <p className="text-[11px] text-muted">
              {current + 1}/{slides.current.length}
            </p>
          </div>
          <div className="h-[calc(100%-24px)] overflow-hidden rounded-xl">
            <VerticalSlider
              slides={slides.current}
              current={current}
              onSelect={setCurrent}
              paused={paused}
            />
          </div>
        </div>
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-hide md:hidden">
        {slides.current.slice(0, 6).map((slide, i) => {
          const thumb = slide.isVideo
            ? `https://i.ytimg.com/vi/${extractYouTubeId(slide.item.videoUrl)}/default.jpg`
            : getImageUrl(slide.item) || "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=200&q=60";
          return (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`shrink-0 w-16 h-10 rounded overflow-hidden border-2 transition-all ${
                i === current ? "border-accent opacity-100" : "border-transparent opacity-60"
              }`}
            >
              <img src={thumb} alt="" className="w-full h-full object-cover" loading="lazy" onError={(e) => { if (!e.target.dataset.fallback) { e.target.dataset.fallback = "1"; e.target.src = getImageUrl({}); } }} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
