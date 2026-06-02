import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Breadcrumb from "@/components/ui/Breadcrumb";
import EmptyState from "@/components/ui/EmptyState";
import { getAllPublicItems, getTags } from "@/lib/api";
import { site } from "@/lib/site";

export const metadata = { title: "Tags" };

function itemTags(item = {}) {
  return (item.tags || [])
    .map((tag) => (typeof tag === "string" ? tag : tag.name || tag.slug))
    .filter(Boolean);
}

function countByTag(items) {
  const counts = {};
  items.forEach((item) => {
    itemTags(item).forEach((tag) => {
      counts[tag] = (counts[tag] || 0) + 1;
    });
  });
  return counts;
}

export default async function TagsPage() {
  const [apiTags, items] = await Promise.all([getTags(), getAllPublicItems()]);
  const tagCounts = countByTag(items);
  const fromItems = items.flatMap(itemTags);
  const tags = [
    ...new Set(
      [
        ...(Array.isArray(apiTags)
          ? apiTags.map((tag) => tag.name || tag.slug)
          : []),
        ...fromItems,
      ].filter(Boolean)
    ),
  ].sort((a, b) => (tagCounts[b] || 0) - (tagCounts[a] || 0));

  const maxCount = Math.max(...tags.map((t) => tagCounts[t] || 0), 1);

  return (
    <>
      <section className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: "Tags", url: `${site.url}/tags` },
            ]}
          />
          <div className="flex items-baseline gap-3 border-b-2 border-ink pb-2.5 mb-4">
            <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
            <h1 className="font-serif text-[28px] m-0">
              Tags ({tags.length})
            </h1>
          </div>
          {tags.length > 0 ? (
            <div className="flex flex-wrap gap-2.5">
              {tags.map((tag) => {
                const count = tagCounts[tag] || 0;
                const size = count / maxCount;
                const fontSize = 0.75 + size * 0.5;
                return (
                  <Link
                    key={tag}
                    href={`/tags/${encodeURIComponent(tag)}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-line rounded-full text-sm font-bold text-muted hover:text-accent hover:border-accent/30 transition-colors bg-paper"
                    style={{ fontSize: `${fontSize}rem` }}
                  >
                    {tag}
                    {count > 0 && (
                      <span className="text-[10px] font-bold text-muted/50 bg-soft px-1.5 py-0.5 rounded-full">
                        {count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState type="tag" message="No tags found." />
          )}
        </div>
      </section>
    </>
  );
}
