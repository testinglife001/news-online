"use client";

import { cn } from "@/lib/utils";

export default function MasonryGrid({ items, renderItem, columns = 3, className }) {
  if (!items || items.length === 0) return null;

  const cols = Math.min(columns, items.length);
  const colItems = Array.from({ length: cols }, () => []);
  items.forEach((item, i) => colItems[i % cols].push(item));

  return (
    <div className={cn("grid gap-4", className)}
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
    >
      {colItems.map((col, ci) => (
        <div key={ci} className="flex flex-col gap-4">
          {col.map((item, ii) => (
            <div key={item._id || item.slug || ii} className="stagger-fade-in" style={{ animationDelay: `${(ii + ci * 2) * 60}ms` }}>
              {renderItem ? renderItem(item) : item.title}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
