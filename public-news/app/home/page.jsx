import JsonLd from "@/components/JsonLd";
import Card from "@/components/Card";
import FeaturedCarousel from "@/components/ui/FeaturedCarousel";
import DualSlider from "@/components/ui/DualSlider";
import LoadMore from "@/components/ui/LoadMore";
import NewsletterSection from "@/components/ui/NewsletterSection";
import ScrollReveal from "@/components/ui/ScrollReveal";
import { getAllPublicItems, getHomeFeed, getVideos } from "@/lib/api";
import { buildBreadcrumbSchema, buildCollectionPageSchema, graph } from "@/lib/schema";
import { site } from "@/lib/site";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const [feed, allItems, videos] = await Promise.all([getHomeFeed(), getAllPublicItems(), getVideos()]);
  const items = allItems.length ? allItems : [feed?.hero, ...(feed?.top || [])].filter(Boolean);

  return (
    <>
      <JsonLd
        data={graph(
          buildCollectionPageSchema({
            name: "Home Feed",
            url: `${site.url}/home`,
            description: "Latest public stories from the newsroom.",
            items,
          }),
          buildBreadcrumbSchema([
            { name: "Home", url: site.url },
            { name: "Home Feed", url: `${site.url}/home` },
          ])
        )}
      />
      <section className="py-6 max-w-container mx-auto w-[calc(100%-32px)]">
        <FeaturedCarousel items={items} />
      </section>
      <div className="section-divider" />
      <ScrollReveal>
        <section className="pb-9 max-w-container mx-auto w-[calc(100%-32px)]">
          <DualSlider items={items} videos={videos} title="Featured Stories" />
        </section>
      </ScrollReveal>
      <div className="section-divider" />
      <ScrollReveal delay={100}>
        <section className="pb-9">
          <div className="max-w-container mx-auto w-[calc(100%-32px)]">
            <div className="flex items-baseline gap-3 border-b-2 border-ink pb-2.5 mb-4">
              <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
              <h2 className="font-serif text-[28px] m-0">
                Top Stories
              </h2>
            </div>
            <LoadMore items={items} pageSize={6} />
          </div>
        </section>
      </ScrollReveal>
      <div className="section-divider" />
      <ScrollReveal delay={200}>
        <NewsletterSection />
      </ScrollReveal>
    </>
  );
}
