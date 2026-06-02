import JsonLd from "@/components/JsonLd";
import Breadcrumb from "@/components/ui/Breadcrumb";
import EmptyState from "@/components/ui/EmptyState";
import LoadMore from "@/components/ui/LoadMore";
import { getContentList } from "@/lib/api";
import { buildCollectionPageSchema, buildBreadcrumbSchema, graph } from "@/lib/schema";
import { site } from "@/lib/site";

export const metadata = { title: "Contents" };

export default async function ContentsPage() {
  const contents = await getContentList();
  const items = Array.isArray(contents)
    ? contents.map((item) => ({ ...item, kind: "contents" }))
    : [];

  return (
    <>
      <JsonLd
        data={graph(
          buildCollectionPageSchema({
            name: "Contents",
            url: `${site.url}/contents`,
            description: "Published public content.",
            items,
          }),
          buildBreadcrumbSchema([
            { name: "Home", url: site.url },
            { name: "Contents", url: `${site.url}/contents` },
          ])
        )}
      />
      <section className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: "Contents", url: `${site.url}/contents` },
            ]}
          />
          <div className="flex items-baseline gap-3 border-b-2 border-ink pb-2.5 mb-4">
            <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
            <h1 className="font-serif text-[28px] m-0">
              Contents
            </h1>
          </div>
          {items.length > 0 ? (
            <LoadMore items={items} pageSize={6} showViewToggle />
          ) : (
            <EmptyState type="default" message="No published content found. Check back later." />
          )}
        </div>
      </section>
    </>
  );
}
