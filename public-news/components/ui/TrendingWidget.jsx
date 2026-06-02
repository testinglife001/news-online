import Link from "next/link";
import { getItemHref, getImageUrl, formatRelativeDate } from "@/lib/utils";

export default function TrendingWidget({ items = [] }) {
  const top = items.filter(Boolean).slice(0, 5);

  if (!top.length) return null;

  return (
    <div>
      <div className="flex items-baseline gap-2.5 border-b-2 border-ink pb-2.5 mb-4">
        <span className="w-1 h-4 bg-accent rounded-full shrink-0" />
        <h2 className="font-serif text-xl m-0">
          Trending Now
        </h2>
      </div>
      <div className="space-y-3">
        {top.map((item, i) => (
          <Link
            key={item._id || item.slug}
            href={getItemHref(item)}
            className="flex items-start gap-3 group"
          >
            <span className="shrink-0 w-7 h-7 rounded-lg bg-gradient-to-br from-accent to-accent-dark text-white text-xs font-bold flex items-center justify-center">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-ink leading-snug group-hover:text-accent transition-colors line-clamp-2">
                {item.title}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[11px] text-muted uppercase tracking-wider font-bold">
                  {item.kind || item.category?.name || "Story"}
                </span>
                {item.published_at && (
                  <>
                    <span className="w-0.5 h-0.5 rounded-full bg-line" />
                    <span className="text-[11px] text-muted">
                      {formatRelativeDate(item.published_at || item.publishedAt || item.createdAt)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
