"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Card from "@/components/Card";
import { cn } from "@/lib/utils";

function FloatingShape({ className, children }) {
  return (
    <div
      className={cn(
        "absolute animate-float opacity-[0.07] dark:opacity-[0.04] pointer-events-none select-none",
        className
      )}
      aria-hidden
    >
      {children}
    </div>
  );
}

export default function AnimatedHero({ lead }) {
  const bgRef = useRef(null);

  useEffect(() => {
    const el = bgRef.current;
    if (!el) return;
    const onScroll = () => {
      const y = window.scrollY;
      el.style.transform = `translateY(${y * 0.15}px)`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section className="relative overflow-hidden border-b border-line">
      <div
        ref={bgRef}
        className="absolute inset-0 bg-gradient-to-br from-accent/[0.03] via-blue/[0.02] to-green/[0.03] dark:from-accent/[0.05] dark:via-blue/[0.03] dark:to-green/[0.05] animate-gradient-shift bg-[length:200%_200%] will-change-transform"
      />

      <FloatingShape className="top-10 left-[5%] w-32 h-32 rounded-full bg-accent blur-3xl" />
      <FloatingShape className="top-20 right-[10%] w-40 h-40 rounded-full bg-blue blur-3xl" />
      <FloatingShape className="bottom-10 left-[15%] w-24 h-24 rounded-full bg-green blur-3xl" />
      <FloatingShape className="bottom-20 right-[5%] w-36 h-36 rounded-full bg-accent blur-3xl" />

      <svg
        className="absolute top-0 right-0 h-full w-auto opacity-[0.03] dark:opacity-[0.02] pointer-events-none"
        viewBox="0 0 400 600"
        fill="none"
        aria-hidden
      >
        <circle cx="350" cy="100" r="80" fill="currentColor" />
        <circle cx="200" cy="400" r="120" fill="currentColor" />
        <circle cx="380" cy="350" r="60" fill="currentColor" />
        <rect x="50" y="500" width="100" height="100" rx="20" fill="currentColor" />
      </svg>

      <div className="relative z-10 max-w-container mx-auto w-[calc(100%-32px)]">
        <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_0.8fr] gap-8 py-10">
          <div className="animate-fade-in-up space-y-6">
            <p className="text-accent text-xs font-black tracking-[0.12em] uppercase m-0">
              Public newsroom
            </p>
            <h1 className="font-serif text-[clamp(36px,6vw,72px)] leading-[.96] tracking-normal m-0 max-w-[900px]">
              News, reports, articles, and image-led stories built for discovery.
            </h1>
            <p className="text-muted text-lg leading-relaxed m-0">
              Browse public content organized for search engines, image discovery
              systems, AI search, and readers.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/home"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-accent text-white text-sm font-bold rounded-full hover:bg-accent-dark transition-colors shadow-md hover:shadow-lg"
              >
                Enter Home
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
              <Link
                href="/news"
                className="inline-flex items-center px-5 py-2.5 border border-line text-muted text-sm font-bold rounded-full hover:bg-soft hover:text-accent transition-colors"
              >
                Latest News
              </Link>
              <Link
                href="/reports"
                className="inline-flex items-center px-5 py-2.5 border border-line text-muted text-sm font-bold rounded-full hover:bg-soft hover:text-accent transition-colors"
              >
                Reports
              </Link>
              <Link
                href="/contents"
                className="inline-flex items-center px-5 py-2.5 border border-line text-muted text-sm font-bold rounded-full hover:bg-soft hover:text-accent transition-colors"
              >
                All Content
              </Link>
            </div>
          </div>

          <div className="animate-fade-in-up" style={{ animationDelay: "0.15s" }}>
            {lead ? (
              <Card item={lead} large />
            ) : (
              <div className="border border-line bg-soft text-muted p-6 rounded">
                Connect the API to load public stories.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
