"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export default function ScrollProgress({ className }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min((scrollTop / docHeight) * 100, 100) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (progress < 2) return null;

  return (
    <div className={cn("fixed top-0 left-0 h-[3px] z-50", className)}>
      <div
        className="h-full bg-gradient-to-r from-accent via-blue to-green transition-all duration-100 shadow-[0_0_8px_rgba(193,18,31,0.4)]"
        style={{ width: `${progress}%` }}
      />
      <div className="absolute top-1 right-1 text-[10px] font-bold text-muted bg-paper/80 backdrop-blur-sm px-1.5 py-0.5 rounded-full border border-line shadow-sm">
        {Math.round(progress)}%
      </div>
    </div>
  );
}
