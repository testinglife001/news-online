"use client";

import { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

export default function ParallaxSection({ children, speed = 0.15, className }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const offset = rect.top;
      const y = (window.innerHeight - offset) * speed;
      const bg = el.querySelector("[data-parallax-bg]");
      if (bg) {
        bg.style.transform = `translateY(${y * 0.3}px) scale(1.1)`;
      }
      el.style.transform = `translateY(${y * -0.05}px)`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [speed]);

  return (
    <div ref={ref} className={cn("relative will-change-transform", className)}>
      {children}
    </div>
  );
}
