import JsonLd from "@/components/JsonLd";
import Card from "@/components/Card";
import Breadcrumb from "@/components/ui/Breadcrumb";
import EmptyState from "@/components/ui/EmptyState";
import { getAllPublicItems } from "@/lib/api";
import { site } from "@/lib/site";

export async function generateMetadata({ params }) {
  return { title: `Tag: ${decodeURIComponent(params.slug)}` };
}

function itemTags(item = {}) {
  return (item.tags || [])
    .map((tag) => (typeof tag === "string" ? tag : tag.name || tag.slug))
    .filter(Boolean);
}

export default async function TagPage({ params }) {
  const tag = decodeURIComponent(params.slug);
  const allItems = await getAllPublicItems();
  const items = allItems.filter((item) =>
    itemTags(item).some((value) => value.toLowerCase() === tag.toLowerCase())
  );

  return (
    <>
      <section className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: "Tags", url: `${site.url}/tags` },
              { name: tag, url: `${site.url}/tags/${params.slug}` },
            ]}
          />
          <div className="flex items-baseline gap-3 border-b-2 border-ink pb-2.5 mb-4">
            <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
            <h1 className="font-serif text-[28px] m-0">
              Tag: {tag}
            </h1>
          </div>
          {items.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {items.map((item, i) => (
                <div key={item._id || item.slug} className="stagger-fade-in" style={{ animationDelay: `${(i % 9) * 50}ms` }}>
                  <Card item={item} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState type="tag" message={`No public items found for tag "${tag}".`} />
          )}
        </div>
      </section>
    </>
  );
}
