import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Breadcrumb from "@/components/ui/Breadcrumb";
import EmptyState from "@/components/ui/EmptyState";
import ImageWithBlur from "@/components/ui/ImageWithBlur";
import { getCategories, getAllPublicItems } from "@/lib/api";
import { getImageUrl } from "@/lib/utils";
import { getImageUrl as fallbackImage } from "@/lib/utils";
import { site } from "@/lib/site";

export const metadata = { title: "Categories" };

export default async function CategoryIndexPage() {
  const [categoriesData, allItems] = await Promise.all([getCategories(), getAllPublicItems()]);
  const categories = Array.isArray(categoriesData) ? categoriesData : categoriesData?.data || [];

  const categoryItems = {};
  allItems.forEach((item) => {
    const slug = item.category?.slug || item.category?.name || item.category || "";
    if (!categoryItems[slug]) categoryItems[slug] = [];
    categoryItems[slug].push(item);
  });

  return (
    <>
      <section className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: "Categories", url: `${site.url}/category` },
            ]}
          />
          <div className="flex items-baseline gap-3 border-b-2 border-ink pb-2.5 mb-4">
            <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
            <h1 className="font-serif text-[28px] m-0">
              Categories ({categories.length})
            </h1>
          </div>
          {categories.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((category) => {
                const slug = category.slug || category.name;
                const items = categoryItems[slug] || [];
                const cover = items.length > 0 ? getImageUrl(items[0]) : null;
                return (
                  <Link
                    key={category._id || slug}
                    href={`/category/${slug}`}
                    className="group relative overflow-hidden rounded-xl border border-line bg-paper hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5"
                  >
                    <div className="aspect-[16/9] relative overflow-hidden">
                      {cover ? (
                          <img
                            src={cover}
                            alt={category.name}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                            onError={(e) => { if (!e.target.dataset.fallback) { e.target.dataset.fallback = "1"; e.target.src = getImageUrl({}); } }}
                          />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-accent/10 via-blue/10 to-green/10 flex items-center justify-center">
                          <svg className="w-10 h-10 text-muted/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                          </svg>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                    </div>
                    <div className="p-3">
                      <h3 className="font-bold text-ink group-hover:text-accent transition-colors">
                        {category.name}
                      </h3>
                      <p className="text-xs text-muted mt-0.5">
                        {items.length} item{items.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState type="category" message="No categories found." />
          )}
        </div>
      </section>
    </>
  );
}
