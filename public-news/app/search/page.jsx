import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Breadcrumb from "@/components/ui/Breadcrumb";
import EmptyState from "@/components/ui/EmptyState";
import LoadMore from "@/components/ui/LoadMore";
import { HighlightText } from "@/components/ui/HighlightText";
import { buildBreadcrumbSchema, buildCollectionPageSchema, graph } from "@/lib/schema";
import { site } from "@/lib/site";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

async function fetchSearchResults(q, page = 1) {
  if (!q) return { items: [], total: 0, totalPages: 0, page: 1 };
  try {
    const res = await fetch(`${API}/api/public/search?q=${encodeURIComponent(q)}&page=${page}&limit=20`, {
      next: { revalidate: 30 },
    });
    if (!res.ok) return { items: [], total: 0, totalPages: 0, page: 1 };
    return await res.json();
  } catch {
    return { items: [], total: 0, totalPages: 0, page: 1 };
  }
}

export async function generateMetadata({ searchParams }) {
  const q = searchParams?.q || "";
  return {
    title: q ? `Search: ${q}` : "Search",
    description: q ? `Search results for "${q}"` : "Search all public content",
  };
}

export default async function SearchPage({ searchParams }) {
  const q = (searchParams?.q || "").trim();
  const page = Math.max(1, Number(searchParams?.page) || 1);
  const { items, total, totalPages } = await fetchSearchResults(q, page);

  return (
    <>
      {items.length > 0 && (
        <JsonLd
          data={graph(
            buildCollectionPageSchema({
              name: `Search: ${q}`,
              url: `${site.url}/search?q=${encodeURIComponent(q)}`,
              description: `Search results for "${q}"`,
              items,
            }),
            buildBreadcrumbSchema([
              { name: "Home", url: site.url },
              { name: "Search", url: `${site.url}/search` },
              { name: q, url: `${site.url}/search?q=${encodeURIComponent(q)}` },
            ])
          )}
        />
      )}
      <section className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: "Search", url: `${site.url}/search` },
              ...(q ? [{ name: q, url: `${site.url}/search?q=${encodeURIComponent(q)}` }] : []),
            ]}
          />
          <div className="flex items-baseline gap-3 border-b-2 border-ink pb-2.5 mb-4">
            <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
            <h1 className="font-serif text-[28px] m-0">
              {q ? `Search: "${q}"` : "Search"}
            </h1>
          </div>
          {!q && (
            <EmptyState type="search" message="Enter a search term above to find articles, news, and reports." />
          )}
          {q && items.length === 0 && (
            <EmptyState type="search" message={`No results matched "${q}". Try a different search term.`} />
          )}
          {items.length > 0 && (
            <>
              <p className="text-sm text-muted mb-6">
                {total} result{total !== 1 ? "s" : ""} found
                {totalPages > 1 && ` (page ${page} of ${totalPages})`}
              </p>
              <div className="space-y-4">
                {items.map((item) => (
                  <Link
                    key={item._id || item.slug}
                    href={`/${item.source === "News" ? "news" : "reports"}/${item.slug}`}
                    className="block border border-line rounded-lg p-4 hover:shadow-md hover:border-accent/20 transition-all group"
                  >
                    <p className="text-accent text-xs font-black uppercase tracking-wider mb-1">
                      <HighlightText text={item.source || item.category?.name || "Story"} query={q} />
                    </p>
                    <h3 className="font-serif text-lg font-bold text-ink group-hover:text-accent transition-colors mb-1">
                      <HighlightText text={item.title} query={q} />
                    </h3>
                    {(item.summary || item.excerpt) && (
                      <p className="text-sm text-muted leading-relaxed line-clamp-2">
                        <HighlightText text={item.summary || item.excerpt || item.meta_description} query={q} />
                      </p>
                    )}
                  </Link>
                ))}
              </div>
              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {page > 1 && (
                    <Link
                      href={`/search?q=${encodeURIComponent(q)}&page=${page - 1}`}
                      className="px-4 py-2 border border-line rounded-lg text-sm font-bold text-ink hover:bg-soft transition-colors"
                    >
                      Previous
                    </Link>
                  )}
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
                    const p = start + i;
                    if (p > totalPages) return null;
                    return (
                      <Link
                        key={p}
                        href={`/search?q=${encodeURIComponent(q)}&page=${p}`}
                        className={`px-3 py-2 rounded-lg text-sm font-bold transition-colors ${
                          p === page
                            ? "bg-ink text-paper"
                            : "border border-line text-ink hover:bg-soft"
                        }`}
                      >
                        {p}
                      </Link>
                    );
                  })}
                  {page < totalPages && (
                    <Link
                      href={`/search?q=${encodeURIComponent(q)}&page=${page + 1}`}
                      className="px-4 py-2 border border-line rounded-lg text-sm font-bold text-ink hover:bg-soft transition-colors"
                    >
                      Next
                    </Link>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
