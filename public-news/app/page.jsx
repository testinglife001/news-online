import JsonLd from "@/components/JsonLd";
import AnimatedHero from "@/components/ui/AnimatedHero";
import Breadcrumb from "@/components/ui/Breadcrumb";
import StatsCounter from "@/components/ui/StatsCounter";
import NewsletterSection from "@/components/ui/NewsletterSection";
import VideoGallery from "@/components/ui/VideoGallery";
import DualSlider from "@/components/ui/DualSlider";
import FeaturedCarousel from "@/components/ui/FeaturedCarousel";
import NewsTicker from "@/components/ui/NewsTicker";
import TrendingWidget from "@/components/ui/TrendingWidget";
import ScrollReveal from "@/components/ui/ScrollReveal";
import Card from "@/components/Card";
import { getAllPublicItems, getCategories, getTags, getVideos } from "@/lib/api";
import { buildBreadcrumbSchema, buildPageSchema, graph } from "@/lib/schema";
import { site } from "@/lib/site";

export default async function LandingPage() {
  const [items, categories, tags, videos] = await Promise.all([
    getAllPublicItems(),
    getCategories(),
    getTags(),
    getVideos(),
  ]);
  const lead = items[0];
  const newsItems = items.filter((i) => i.kind !== "reports");
  const reportItems = items.filter((i) => i.kind === "reports");
  const catCount = Array.isArray(categories) ? categories.length : categories?.data?.length || 0;
  const tagCount = Array.isArray(tags) ? tags.length : 0;
  const counts = {
    articles: items.length,
    categories: catCount,
    tags: tagCount,
    reports: reportItems.length,
  };
  const schema = graph(
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: site.name,
      url: site.url,
      potentialAction: {
        "@type": "SearchAction",
        target: `${site.url}/contents?search={search_term_string}`,
        "query-input": "required name=search_term_string"
      }
    },
    buildPageSchema({
      name: site.name,
      url: site.url,
      description: "News, reports, articles, and image-led stories built for discovery."
    }),
    buildBreadcrumbSchema([{ name: "Home", url: site.url }])
  );

  return (
    <>
      <JsonLd data={schema} />

      {/* Breaking News Marquee */}
      <NewsTicker />

      <AnimatedHero lead={lead} />

      <div className="max-w-container mx-auto w-[calc(100%-32px)] mt-6">
        <Breadcrumb items={[{ name: "Home", url: site.url }]} />
      </div>

      {/* Featured Carousel (horizontal slider) */}
      <div className="max-w-container mx-auto w-[calc(100%-32px)] mt-8">
        <ScrollReveal>
          <FeaturedCarousel items={items.slice(0, 5)} />
        </ScrollReveal>
      </div>

      <div className="max-w-container mx-auto w-[calc(100%-32px)] mt-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Main Feed */}
        <div className="lg:col-span-3 space-y-12">
          <ScrollReveal>
            <DualSlider items={items} videos={videos} title="Featured Stories" />
          </ScrollReveal>

          {/* Latest News Grid */}
          <ScrollReveal delay={100}>
            <section>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                <span className="w-1.5 h-6 bg-blue-600 rounded-full" />
                Latest News
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {newsItems.slice(0, 6).map((item) => (
                  <Card key={item._id} item={item} />
                ))}
              </div>
            </section>
          </ScrollReveal>

          {/* Reports Row */}
          {reportItems.length > 0 && (
            <ScrollReveal delay={150}>
              <section>
                <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-amber-500 rounded-full" />
                  Reports & Analysis
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {reportItems.slice(0, 4).map((item) => (
                    <Card key={item._id} item={item} />
                  ))}
                </div>
              </section>
            </ScrollReveal>
          )}

          <ScrollReveal delay={200}>
            <VideoGallery videos={videos} title="Featured Videos" />
          </ScrollReveal>
        </div>

        {/* Sidebar */}
        <aside className="space-y-8">
          {/* Trending */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <TrendingWidget items={items} />
          </div>

          {/* Categories */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-baseline gap-2.5 border-b-2 border-slate-800 pb-2.5 mb-4">
              <span className="w-1 h-4 bg-blue-600 rounded-full shrink-0" />
              <h3 className="font-serif text-xl">Categories</h3>
            </div>
            <ul className="space-y-2">
              {categories.slice(0, 8).map((cat) => (
                <li key={cat._id}>
                  <a href={`/category/${cat.slug}`} className="flex items-center justify-between group">
                    <span className="text-slate-600 group-hover:text-blue-600 transition-colors text-sm font-medium">{cat.name}</span>
                    <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">{cat.count || ""}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Tags */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-baseline gap-2.5 border-b-2 border-slate-800 pb-2.5 mb-4">
              <span className="w-1 h-4 bg-emerald-500 rounded-full shrink-0" />
              <h3 className="font-serif text-xl">Popular Tags</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {tags.slice(0, 12).map((tag) => (
                <a key={tag._id} href={`/tags/${tag.slug}`} className="bg-slate-100 text-slate-700 px-3 py-1.5 rounded-full text-xs font-medium hover:bg-emerald-50 hover:text-emerald-700 transition-colors">{tag.name}</a>
              ))}
            </div>
          </div>

          {/* Related News */}
          {newsItems.length > 0 && (
            <div className="bg-gradient-to-br from-sky-50 to-white rounded-xl border border-sky-200 p-5 shadow-sm">
              <div className="flex items-baseline gap-2.5 border-b-2 border-sky-300 pb-2.5 mb-4">
                <span className="w-1 h-4 bg-sky-500 rounded-full shrink-0" />
                <h3 className="font-serif text-xl text-sky-900">Related News</h3>
              </div>
              <ul className="space-y-3">
                {newsItems.slice(0, 5).map((item) => (
                  <li key={item._id}>
                    <a href={`/contents/${item.slug}`} className="group flex gap-3">
                      <span className="shrink-0 w-1.5 bg-sky-200 rounded-full group-hover:bg-sky-500 transition-colors" />
                      <span className="text-sm text-slate-700 group-hover:text-sky-700 transition-colors line-clamp-2 font-medium">{item.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Related Reports */}
          {reportItems.length > 0 && (
            <div className="bg-gradient-to-br from-amber-50 to-white rounded-xl border border-amber-200 p-5 shadow-sm">
              <div className="flex items-baseline gap-2.5 border-b-2 border-amber-300 pb-2.5 mb-4">
                <span className="w-1 h-4 bg-amber-500 rounded-full shrink-0" />
                <h3 className="font-serif text-xl text-amber-900">Related Reports</h3>
              </div>
              <ul className="space-y-3">
                {reportItems.slice(0, 5).map((item) => (
                  <li key={item._id}>
                    <a href={`/contents/${item.slug}`} className="group flex gap-3">
                      <span className="shrink-0 w-1.5 bg-amber-200 rounded-full group-hover:bg-amber-500 transition-colors" />
                      <span className="text-sm text-slate-700 group-hover:text-amber-700 transition-colors line-clamp-2 font-medium">{item.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Newsletter */}
          <NewsletterSection />
        </aside>
      </div>

      <div className="section-divider mt-12" />
      <ScrollReveal delay={300}>
        <StatsCounter counts={counts} />
      </ScrollReveal>
    </>
  );
}
