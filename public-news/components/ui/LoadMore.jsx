"use client";

import { useState, useEffect, useRef } from "react";
import Card from "@/components/Card";
import ViewToggle from "@/components/ui/ViewToggle";
import MasonryGrid from "@/components/ui/MasonryGrid";
import { cn } from "@/lib/utils";

export default function LoadMore({ items = [], pageSize = 6, title, showViewToggle = false }) {
  const [visible, setVisible] = useState(pageSize);
  const [viewMode, setViewMode] = useState("grid");
  const sentinelRef = useRef(null);

  const shown = items.slice(0, visible);
  const hasMore = visible < items.length;

  useEffect(() => {
    if (!hasMore) return;
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible((v) => Math.min(v + pageSize, items.length));
        }
      },
      { rootMargin: "400px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, pageSize, items.length]);

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        {title && <h2 className="font-serif text-xl m-0">{title}</h2>}
        {showViewToggle && (
          <ViewToggle value={viewMode} onChange={setViewMode} />
        )}
      </div>

      {shown.length === 0 ? null : viewMode === "masonry" ? (
        <MasonryGrid
          items={shown}
          renderItem={(item) => <Card item={item} />}
          columns={3}
        />
      ) : viewMode === "list" ? (
        <div className="space-y-4">
          {shown.map((item, i) => (
            <div
              key={item._id || item.slug}
              className="stagger-fade-in"
              style={{ animationDelay: `${(i % pageSize) * 50}ms` }}
            >
              <div className="flex gap-4 border border-line rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="w-32 h-24 shrink-0 rounded overflow-hidden bg-soft">
                  {(() => {
                    const img = item.heroImage?.cloudinary_secure_url || item.heroImage?.url || item.og_image || "";
                    return img ? (
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    ) : null;
                  })()}
                </div>
                <div className="flex-1 min-w-0">
                  <Card item={item} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {shown.map((item, i) => (
            <div
              key={item._id || item.slug}
              className="stagger-fade-in"
              style={{ animationDelay: `${(i % pageSize) * 50}ms` }}
            >
              <Card item={item} />
            </div>
          ))}
        </div>
      )}

      {hasMore && (
        <div className="mt-8 text-center" ref={sentinelRef}>
          <button
            onClick={() => setVisible((v) => v + pageSize)}
            className="inline-flex items-center gap-2 px-6 py-3 border border-line rounded-full text-sm font-bold text-muted hover:text-accent hover:border-accent/30 transition-colors bg-paper"
          >
            Load More ({items.length - visible} remaining)
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}
