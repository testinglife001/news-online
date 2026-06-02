import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Card from "@/components/Card";
import Breadcrumb from "@/components/ui/Breadcrumb";
import EmptyState from "@/components/ui/EmptyState";
import { getAllPublicItems, getCategories } from "@/lib/api";
import { site } from "@/lib/site";

export async function generateMetadata({ params }) {
  return { title: `Category: ${params.slug}` };
}

export default async function CategoryPage({ params }) {
  const [allItems, categoriesData] = await Promise.all([getAllPublicItems(), getCategories()]);
  const slug = params.slug.toLowerCase();
  const allCategories = Array.isArray(categoriesData) ? categoriesData : categoriesData?.data || [];
  const items = allItems.filter((item) => {
    const category = item.category?.slug || item.category?.name || item.category || "";
    return String(category).toLowerCase() === slug;
  });

  return (
    <>
      <section className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: "Categories", url: `${site.url}/category` },
              { name: params.slug, url: `${site.url}/category/${params.slug}` },
            ]}
          />
          <div className="flex items-baseline gap-3 border-b-2 border-ink pb-2.5 mb-4">
            <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
            <h1 className="font-serif text-[28px] m-0">
              Category: {params.slug}
            </h1>
          </div>

          {allCategories.length > 1 && (
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-3 mb-5 -mx-1 px-1">
              {allCategories.map((cat) => {
                const catSlug = cat.slug || cat.name;
                const isActive = catSlug.toLowerCase() === slug;
                return (
                  <Link
                    key={cat._id || catSlug}
                    href={`/category/${catSlug}`}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
                      isActive
                        ? "bg-accent text-white border-accent"
                        : "bg-paper text-muted border-line hover:text-accent hover:border-accent/30"
                    }`}
                  >
                    {cat.name}
                  </Link>
                );
              })}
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
            <EmptyState type="category" message={`No public items found for "${params.slug}".`} />
          )}
        </div>
      </section>
    </>
  );
}
