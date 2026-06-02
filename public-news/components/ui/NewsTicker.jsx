"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { getItemHref, getImageUrl } from "@/lib/utils";

const breakingHeadlines = [
  "Global Summit Announces New Climate Agreement",
  "Tech Giant Reveals Revolutionary AI Platform",
  "Markets Hit Record Highs Amid Economic Recovery",
  "Major Breakthrough in Renewable Energy Storage",
  "International Space Station Welcomes New Crew",
  "Historic Peace Deal Signed in Middle East",
];

export default function NewsTicker() {
  const [items, setItems] = useState([]);
  const [paused, setPaused] = useState(false);
  const [label, setLabel] = useState("Live");
  const fetched = useRef(false);

  useEffect(() => {
    if (fetched.current) return;
    fetched.current = true;
    const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";
    Promise.all([
      fetch(`${API}/api/news/public`).then((r) => (r.ok ? r.json() : [])),
      fetch(`${API}/api/reports/approved`).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([news, reports]) => {
        const all = [
          ...(Array.isArray(news) ? news.map((i) => ({ ...i, kind: "news" })) : []),
          ...(Array.isArray(reports) ? reports.map((i) => ({ ...i, kind: "reports" })) : []),
        ];
        all.sort((a, b) => {
          const da = new Date(a.published_at || a.publishedAt || a.createdAt || 0);
          const db = new Date(b.published_at || b.publishedAt || b.createdAt || 0);
          return db - da;
        });
        setItems(all.slice(0, 15));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setLabel((prev) => (prev === "Live" ? "Breaking" : "Live"));
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const displayItems = items.length > 0 ? items : breakingHeadlines.map((title, i) => ({ title, kind: "headline", _id: `hl-${i}`, slug: title.toLowerCase().replace(/\s+/g, "-") }));

  const doubled = [...displayItems, ...displayItems, ...displayItems];

  return (
    <div
      className="relative flex items-center h-10 bg-gradient-to-r from-ink via-accent/90 to-ink border-b border-line overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      role="marquee"
      aria-live="polite"
      aria-label="Breaking news and live headlines"
    >
      <div className="relative z-10 flex items-center gap-1.5 px-3 h-full bg-accent text-white text-xs font-black uppercase tracking-wider shrink-0">
        <span className="relative flex w-2 h-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
        </span>
        <span className="transition-opacity duration-300">{label}</span>
      </div>
      <div className="flex items-center gap-2 px-3 h-full bg-accent/10 text-accent text-[10px] font-black uppercase tracking-wider shrink-0 border-r border-accent/20">
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M13.469 11.297l6.458-3.87a1 1 0 011.073.018 1 1 0 01.5.875v7.36a1 1 0 01-.5.875 1 1 0 01-1.073.017l-6.458-3.87a1 1 0 010-1.723zM2.5 6.39h7.36a1 1 0 011 .995v7.36a1 1 0 01-1 .995H2.5a1 1 0 01-1-.995v-7.36a1 1 0 011-.995z" />
        </svg>
        <span>Now</span>
      </div>
      <div className="flex-1 overflow-hidden relative">
        <div
          className="flex gap-12 whitespace-nowrap py-2"
          style={{
            animation: `ticker 50s linear infinite`,
            animationPlayState: paused ? "paused" : "running",
          }}
        >
          {doubled.map((item, i) => (
            <Link
              key={`${item._id || item.slug}-${i}`}
              href={item.kind === "headline" ? "/news" : getItemHref(item)}
              className="inline-flex items-center gap-2 h-6 text-xs shrink-0 group"
            >
              {item.kind !== "headline" && (
                <span className="font-bold text-white/60 uppercase text-[10px] tracking-wider bg-white/10 px-1.5 py-0.5 rounded">
                  {item.kind === "news" ? "News" : "Report"}
                </span>
              )}
              <span className="text-white/90 font-medium group-hover:text-white transition-colors">
                {item.title}
              </span>
              {i < doubled.length - 1 && (
                <span className="w-1 h-1 rounded-full bg-accent/40 ml-1" />
              )}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
