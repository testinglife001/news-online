"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { getItemHref, getImageUrl } from "@/lib/utils";
import { cn } from "@/lib/utils";

const SWIPE_THRESHOLD = 50;

export default function FeaturedCarousel({ items = [] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef(null);

  const featured = items.filter(Boolean).slice(0, 5);
  const total = featured.length;

  const goTo = useCallback(
    (index) => setCurrent(((index % total) + total) % total),
    [total]
  );

  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  const handleTouchStart = (e) => {
    touchStart.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStart.current === null) return;
    const diff = touchStart.current - e.changedTouches[0].clientX;
    touchStart.current = null;
    if (Math.abs(diff) < SWIPE_THRESHOLD) return;
    if (diff > 0) next();
    else prev();
  };

  useEffect(() => {
    if (total < 2 || paused) return;
    const id = setInterval(next, 5000);
    return () => clearInterval(id);
  }, [total, paused, next]);

  if (!total) return null;

  const item = featured[current];

  return (
    <section
      className="relative overflow-hidden rounded-xl bg-ink"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured stories"
    >
      <div className="relative aspect-[21/9] max-h-[520px]">
        {featured.map((slide, i) => (
          <div
            key={slide._id || slide.slug}
            className={cn(
              "absolute inset-0 transition-opacity duration-700",
              i === current ? "opacity-100 z-10" : "opacity-0 z-0"
            )}
            role="group"
            aria-roledescription="slide"
            aria-label={`Slide ${i + 1} of ${total}`}
          >
            <img
              src={getImageUrl(slide)}
              alt=""
              className="w-full h-full object-cover"
              onError={(e) => { if (e.target.src !== getImageUrl({})) e.target.src = getImageUrl({}); }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          </div>
        ))}

        <div className="absolute bottom-0 left-0 right-0 z-20 p-6 sm:p-10">
          <div className="max-w-container mx-auto">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-accent text-white text-xs font-bold uppercase tracking-wider mb-3">
              {item.kind || item.category?.name || "Featured"}
            </span>
            <h2 className="font-serif text-white text-[clamp(24px,4vw,48px)] leading-[1.05] mb-3 max-w-[800px]">
              <Link href={getItemHref(item)} className="hover:underline decoration-white/30">
                {item.title}
              </Link>
            </h2>
            <p className="text-white/70 text-sm sm:text-base leading-relaxed max-w-[600px] line-clamp-2">
              {item.summary || item.excerpt || item.meta_description || ""}
            </p>
          </div>
        </div>
      </div>

      {total > 1 && (
        <>
          <button
            onClick={prev}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm text-white flex items-center justify-center hover:bg-white/20 transition-colors"
            aria-label="Previous slide"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={next}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm text-white flex items-center justify-center hover:bg-white/20 transition-colors"
            aria-label="Next slide"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <div className="absolute bottom-4 right-4 sm:right-10 z-20 flex gap-2">
            {featured.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                className={cn(
                  "w-2 h-2 rounded-full transition-all duration-300",
                  i === current
                    ? "bg-white w-6"
                    : "bg-white/40 hover:bg-white/60"
                )}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
