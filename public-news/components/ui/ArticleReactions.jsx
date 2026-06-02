"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

const REACTIONS = [
  { emoji: "👍", label: "Like", key: "like" },
  { emoji: "❤️", label: "Love", key: "love" },
  { emoji: "💡", label: "Insightful", key: "insightful" },
  { emoji: "😮", label: "Surprising", key: "surprising" },
];

function getStored(slug) {
  try {
    return JSON.parse(localStorage.getItem(`reactions_${slug}`) || "{}");
  } catch { return {}; }
}

function setStored(slug, data) {
  try {
    localStorage.setItem(`reactions_${slug}`, JSON.stringify(data));
  } catch {}
}

export default function ArticleReactions({ slug }) {
  const [selected, setSelected] = useState({});

  useEffect(() => {
    setSelected(getStored(slug));
  }, [slug]);

  const handleReact = (key) => {
    const current = getStored(slug);
    const next = { ...current };
    if (next[key]) delete next[key];
    else next[key] = true;
    setSelected(next);
    setStored(slug, next);
  };

  return (
    <div className="mt-8 pt-6 border-t border-line">
      <p className="text-xs font-bold text-muted uppercase tracking-widest mb-3">
        React to this article
      </p>
      <div className="flex items-center gap-2">
        {REACTIONS.map((r) => (
          <button
            key={r.key}
            onClick={() => handleReact(r.key)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm transition-all",
              selected[r.key]
                ? "bg-accent/10 border-accent/30 text-ink"
                : "bg-paper border-line text-muted hover:border-accent/30 hover:text-ink"
            )}
            title={r.label}
            aria-label={r.label}
          >
            <span className="text-base leading-none">{r.emoji}</span>
            <span className="text-xs font-medium">{r.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
