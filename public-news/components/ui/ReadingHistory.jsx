"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getItemHref } from "@/lib/utils";

function getHistory() {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("news-history") || "[]");
  } catch {
    return [];
  }
}

function getReadTime() {
  if (typeof window === "undefined") return 0;
  try {
    return Number(localStorage.getItem("news-read-time") || "0");
  } catch { return 0; }
}

function addReadTime(minutes) {
  try {
    const total = getReadTime() + (minutes || 1);
    localStorage.setItem("news-read-time", String(total));
  } catch {}
}

export { getReadTime };

export function addToHistory(item) {
  try {
    const history = getHistory();
    const filtered = history.filter((h) => h.slug !== item.slug);
    filtered.unshift({
      slug: item.slug,
      title: item.title,
      kind: item.kind,
      image: item.heroImage?.cloudinary_secure_url || item.og_image || "",
      readingTime: item.readingTime || 0,
      viewedAt: Date.now(),
    });
    localStorage.setItem("news-history", JSON.stringify(filtered.slice(0, 10)));
    if (item.readingTime) addReadTime(item.readingTime);
  } catch {}
}

export default function ReadingHistory() {
  const [history, setHistory] = useState([]);
  const [readTime, setReadTime] = useState(0);

  useEffect(() => {
    setHistory(getHistory());
    setReadTime(getReadTime());
    const onFocus = () => {
      setHistory(getHistory());
      setReadTime(getReadTime());
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  if (history.length === 0) return null;

  return (
    <div>
      <div className="flex items-baseline gap-2.5 border-b-2 border-ink pb-2.5 mb-4">
        <span className="w-1 h-4 bg-accent rounded-full shrink-0" />
        <h2 className="font-serif text-xl m-0">
          Recently Viewed
        </h2>
      </div>
      {readTime > 0 && (
        <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-soft rounded-lg border border-line">
          <svg className="w-4 h-4 text-accent shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p className="text-xs font-bold text-ink">{readTime} min read</p>
            <p className="text-[10px] text-muted">Total reading time saved</p>
          </div>
        </div>
      )}
      <div className="space-y-3">
        {history.map((item) => (
          <Link
            key={item.slug}
            href={getItemHref(item)}
            className="flex items-center gap-3 group"
          >
            {item.image && (
              <img
                src={item.image}
                alt=""
                className="w-10 h-10 rounded object-cover bg-soft shrink-0"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-ink leading-snug group-hover:text-accent transition-colors line-clamp-2">
                {item.title}
              </p>
              <p className="text-[11px] text-muted uppercase tracking-wider font-bold mt-0.5">
                {item.kind || "Story"}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
