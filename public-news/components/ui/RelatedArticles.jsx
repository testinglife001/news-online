"use client";

import Card from "@/components/Card";

function getTags(item) {
  if (!item.tags) return [];
  return item.tags.map((t) => {
    if (typeof t === "string") return t.toLowerCase();
    if (t && t.name) return t.name.toLowerCase();
    return "";
  }).filter(Boolean);
}

export default function RelatedArticles({ current, items = [] }) {
  const currentTags = getTags(current);
  const currentCategory =
    current.category?.name?.toLowerCase() ||
    current.category?.toLowerCase() ||
    current.kind?.toLowerCase();

  const scored = items
    .filter(Boolean)
    .map((item) => {
      let score = 0;

      if (item.kind === current.kind) score += 3;

      const itemCategory =
        item.category?.name?.toLowerCase() ||
        item.category?.toLowerCase();
      if (currentCategory && itemCategory === currentCategory) {
        score += 5;
      }

      if (currentTags.length > 0) {
        const itemTags = getTags(item);
        for (const tag of itemTags) {
          if (currentTags.includes(tag)) score += 2;
        }
      }

      const date =
        item.published_at ||
        item.publishedAt ||
        item.publishDate ||
        item.createdAt;

      return { item, score, date };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(b.date || 0) - new Date(a.date || 0);
    })
    .slice(0, 4);

  if (!scored.length) return null;

  return (
    <div>
      <div className="flex items-baseline gap-2.5 border-b-2 border-ink pb-2.5 mb-4">
        <span className="w-1 h-4 bg-accent rounded-full shrink-0" />
        <h2 className="font-serif text-xl m-0">
          Related
        </h2>
      </div>
      <div className="space-y-4">
        {scored.map(({ item }) => (
          <Card key={item._id || item.slug} item={item} />
        ))}
      </div>
    </div>
  );
}
