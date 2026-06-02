import { notFound } from "next/navigation";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Breadcrumb from "@/components/ui/Breadcrumb";
import Card from "@/components/Card";
import FollowButton from "@/components/ui/FollowButton";
import { getAuthorItems } from "@/lib/api";
import { site } from "@/lib/site";
import { buildAuthorSchema } from "@/lib/schema";

export async function generateMetadata({ params }) {
  const slug = decodeURIComponent(params.slug).replace(/-/g, " ");
  const result = await getAuthorItems(slug);
  if (!result?.author?.name) return {};
  return {
    title: `Articles by ${result.author.name}`,
    description: result.author.bio || `Read articles by ${result.author.name}`,
  };
}

export default async function AuthorPage({ params }) {
  const slug = decodeURIComponent(params.slug).replace(/-/g, " ");
  const result = await getAuthorItems(slug);
  if (!result?.data?.length && !result?.author?.name) notFound();

  const { author, data: items } = result;
  const authorUrl = `${site.url}/author/${params.slug}`;

  return (
    <>
      {author.name && <JsonLd data={buildAuthorSchema(author)} />}

      <section className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: `Author: ${author.name}`, url: authorUrl },
            ]}
          />

          <div className="bg-soft border border-line rounded-lg p-6 md:p-8 mb-8">
            <div className="flex items-center gap-4 md:gap-6">
              {author.image ? (
                <img
                  src={author.image}
                  alt={author.name}
                  className="w-16 h-16 md:w-20 md:h-20 rounded-full object-cover border-2 border-line"
                  onError={(e) => { if (!e.target.dataset.fallback) { e.target.dataset.fallback = "1"; e.target.style.display = "none"; } }}
                />
              ) : (
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-accent/10 flex items-center justify-center text-accent font-bold text-2xl shrink-0">
                  {(author.name || "A").charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="font-serif text-[28px] md:text-[36px] leading-tight">
                    {author.name}
                  </h1>
                  <FollowButton authorName={author.name} />
                </div>
                {author.bio && (
                  <p className="text-muted leading-relaxed">{author.bio}</p>
                )}
                <p className="text-sm text-muted font-medium mt-2">
                  {author.articleCount} article{author.articleCount !== 1 ? "s" : ""}
                </p>
              </div>
            </div>
          </div>

          {items.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item) => (
                <Card key={item._id || item.slug} item={item} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 border border-line bg-soft rounded-lg">
              <p className="text-muted text-lg">No articles found for this author.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
