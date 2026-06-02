"use client";

import { useState, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";

function extractHeadings(html) {
  if (!html) return [];
  const regex = /<h([23])(?:\s[^>]*)?>(.*?)<\/h\1>/gi;
  const headings = [];
  let match;
  while ((match = regex.exec(html)) !== null) {
    const level = parseInt(match[1]);
    const text = match[2].replace(/<[^>]*>/g, "").trim();
    if (text) {
      const id = text.toLowerCase().replace(/[^\w]+/g, "-").replace(/^-|-$/g, "");
      headings.push({ level, text, id });
    }
  }
  return headings;
}

export default function TableOfContents({ html, className }) {
  const [activeId, setActiveId] = useState(null);
  const headings = useMemo(() => extractHeadings(html), [html]);

  useEffect(() => {
    if (headings.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-80px 0px -60% 0px" }
    );
    for (const h of headings) {
      const el = document.getElementById(h.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [headings]);

  if (headings.length < 2) return null;

  return (
    <nav className={cn("space-y-1", className)}>
      <p className="text-xs font-bold text-ink uppercase tracking-widest mb-3">On this page</p>
      {headings.map((h) => (
        <a
          key={h.id}
          href={`#${h.id}`}
          onClick={(e) => {
            e.preventDefault();
            const el = document.getElementById(h.id);
            if (el) el.scrollIntoView({ behavior: "smooth" });
          }}
          className={cn(
            "block text-sm leading-snug py-1 border-l-2 pl-3 transition-all",
            activeId === h.id
              ? "border-accent text-accent font-bold"
              : "border-line text-muted hover:text-ink hover:border-muted"
          )}
          style={{ paddingLeft: `${12 + (h.level - 2) * 12}px` }}
        >
          {h.text}
        </a>
      ))}
    </nav>
  );
}
