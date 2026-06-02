"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

const FALLBACK_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='225' viewBox='0 0 400 225'%3E%3Crect fill='%23f3f6fc' width='400' height='225'/%3E%3Ctext x='200' y='112' text-anchor='middle' fill='%2394a3b8' font-size='14' font-family='system-ui'%3ENo image%3C/text%3E%3C/svg%3E";

export default function ImageWithBlur({
  src,
  alt = "",
  className,
  wrapperClassName,
  aspectRatio = "16 / 9",
  ...props
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [inView, setInView] = useState(false);
  const imgRef = useRef(null);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || !src || error) return;
    const img = new Image();
    img.onload = () => setLoaded(true);
    img.onerror = () => {
      setError(true);
      setLoaded(true);
    };
    img.src = src;
  }, [inView, src, error]);

  return (
    <div
      ref={wrapperRef}
      className={cn("relative overflow-hidden bg-soft", wrapperClassName)}
      style={aspectRatio !== "auto" ? { aspectRatio } : undefined}
    >
      {!loaded && !error && (
        <div className="absolute inset-0 animate-shimmer bg-gradient-to-r from-soft via-line/40 to-soft bg-[length:200%_100%]" />
      )}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-muted/40 bg-soft">
          <svg className="w-8 h-8 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className="text-[10px] font-medium">No image</span>
        </div>
      )}
      {inView && !error && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          className={cn(
            "w-full h-full object-cover transition-all duration-700",
            loaded ? "opacity-100 scale-100 blur-0" : "opacity-0 scale-[1.03] blur-sm",
            className
          )}
          {...props}
        />
      )}
    </div>
  );
}
