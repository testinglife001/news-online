"use client";

import { useState, useEffect, useRef } from "react";

function AnimatedNumber({ end, duration = 1500 }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const startTime = performance.now();
          const step = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.floor(eased * end));
            if (progress < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [end, duration]);

  return <span ref={ref}>{count.toLocaleString()}</span>;
}

const statItems = [
  { key: "articles", end: 0, label: "Articles & Stories", suffix: "+", icon: "M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" },
  { key: "categories", end: 0, label: "Categories", suffix: "+", icon: "M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" },
  { key: "tags", end: 0, label: "Tags", suffix: "+", icon: "M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" },
  { key: "reports", end: 0, label: "Approved Reports", suffix: "+", icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" },
];

export default function StatsCounter({ counts }) {
  return (
    <section className="py-14 border-b border-line">
      <div className="max-w-container mx-auto w-[calc(100%-32px)]">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {statItems.map((item, i) => (
            <div
              key={item.key}
              className="text-center p-6 rounded-xl border border-line bg-gradient-to-b from-soft to-paper stagger-fade-in"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <svg
                className="w-7 h-7 mx-auto mb-3 text-accent"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={item.icon} />
              </svg>
              <div className="font-serif text-[clamp(32px,4vw,48px)] font-bold text-ink leading-none mb-1">
                <AnimatedNumber end={counts[item.key] || 0} />
                <span>{item.suffix}</span>
              </div>
              <p className="text-muted text-sm font-medium m-0">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
