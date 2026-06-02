import JsonLd from "@/components/JsonLd";
import Breadcrumb from "@/components/ui/Breadcrumb";
import EmptyState from "@/components/ui/EmptyState";
import LoadMore from "@/components/ui/LoadMore";
import { getNewsList } from "@/lib/api";
import { buildCollectionPageSchema, graph } from "@/lib/schema";
import { site } from "@/lib/site";

export const metadata = { title: "News" };

export default async function NewsPage() {
  const news = await getNewsList();
  const items = Array.isArray(news)
    ? news.map((item) => ({ ...item, kind: "news" }))
    : [];

  return (
    <>
      <JsonLd
        data={graph(
          buildCollectionPageSchema({
            name: "News",
            url: `${site.url}/news`,
            description: "Latest public news stories.",
            items,
          })
        )}
      />
      <section className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: "News", url: `${site.url}/news` },
            ]}
          />
          <div className="flex items-baseline gap-3 border-b-2 border-ink pb-2.5 mb-4">
            <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
            <h1 className="font-serif text-[28px] m-0">
              News
            </h1>
          </div>
          {items.length > 0 ? (
            <LoadMore items={items} pageSize={6} showViewToggle />
          ) : (
            <EmptyState type="news" message="No published news found. Check back later for the latest stories." />
          )}
        </div>
      </section>
    </>
  );
}
