import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Card from "@/components/Card";
import Breadcrumb from "@/components/ui/Breadcrumb";
import EmptyState from "@/components/ui/EmptyState";
import { getSubcategoryItems } from "@/lib/api";
import { buildCollectionPageSchema, graph } from "@/lib/schema";
import { site } from "@/lib/site";

export async function generateMetadata({ params }) {
  const data = await getSubcategoryItems(params.slug);
  if (!data) return { title: "Subcategory Not Found" };
  return { title: `Subcategory: ${data.title}` };
}

export default async function SubcategoryPage({ params }) {
  const data = await getSubcategoryItems(params.slug);

  if (!data) {
    return (
      <section className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: "Subcategory", url: `${site.url}/subcategory` },
              { name: params.slug, url: `${site.url}/subcategory/${params.slug}` },
            ]}
          />
          <EmptyState type="subcategory" message={`Subcategory "${params.slug}" not found.`} />
        </div>
      </section>
    );
  }

  const items = Array.isArray(data.items) ? data.items : [];
  const sub = data.taxonomy;

  return (
    <>
      <JsonLd
        data={graph(
          buildCollectionPageSchema({
            name: data.title,
            url: `${site.url}/subcategory/${params.slug}`,
            description: `Browse items in subcategory: ${data.title}`,
            items,
          })
        )}
      />
      <section className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: "Categories", url: `${site.url}/category` },
              ...(sub?.category?.slug
                ? [{ name: sub.category.name, url: `${site.url}/category/${sub.category.slug}` }]
                : []),
              { name: data.title, url: `${site.url}/subcategory/${params.slug}` },
            ]}
          />
          <div className="flex items-baseline gap-3 border-b-2 border-ink pb-2.5 mb-4">
            <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
            <h1 className="font-serif text-[28px] m-0">
              {data.title}
            </h1>
            <span className="text-xs text-muted font-bold uppercase tracking-wider">
              {items.length} item{items.length !== 1 ? "s" : ""}
            </span>
          </div>

          {sub?.category && (
            <div className="mb-6">
              <Link
                href={`/category/${sub.category.slug}`}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-muted bg-soft rounded-full hover:text-accent hover:bg-accent/5 transition-colors"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
                {sub.category.name}
              </Link>
            </div>
          )}

          {items.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {items.map((item, i) => (
                <div key={item._id || item.slug} className="stagger-fade-in" style={{ animationDelay: `${(i % 9) * 50}ms` }}>
                  <Card item={item} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState type="subcategory" message={`No public items found for "${data.title}".`} />
          )}
        </div>
      </section>
    </>
  );
}
