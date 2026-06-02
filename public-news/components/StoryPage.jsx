import JsonLd from "@/components/JsonLd";
import Breadcrumb from "@/components/ui/Breadcrumb";
import ImageWithBlur from "@/components/ui/ImageWithBlur";
import { buildArticleSchema, buildBreadcrumbSchema, buildImageSchemasForContent, buildNewsSchema, buildReportSchema, graph } from "@/lib/schema";
import { getCanonical, getDescription, getImage, getImageAlt, getKeywords, getTitle } from "@/lib/seo";
import { site } from "@/lib/site";

function stripHtml(value = "") {
  return String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function contentHtml(item = {}) {
  return item.body || item.richText || item.content_html || item.content || "";
}

function schemaFor(item = {}, kind = "contents") {
  const article =
    kind === "news"
      ? buildNewsSchema({ ...item, kind })
      : kind === "reports"
        ? buildReportSchema({ ...item, kind })
        : buildArticleSchema({ ...item, kind });

  return graph(
    article,
    buildBreadcrumbSchema([
      { name: "Home", url: site.url },
      { name: kind === "reports" ? "Reports" : kind === "news" ? "News" : "Contents", url: `${site.url}/${kind}` },
      { name: item.title, url: getCanonical(item, kind) },
    ]),
    ...buildImageSchemasForContent(item)
  );
}

export default function StoryPage({ item, kind = "contents" }) {
  const image = getImage(item);
  const html = contentHtml(item);
  const plain = stripHtml(html || item.summary || item.excerpt);
  const readingTime = item.reading_time || item.readingTime || Math.max(1, Math.ceil((plain.split(/\s+/).filter(Boolean).length || 1) / 200));
  const publishDate = item.publish_date || item.published_at || item.publishedAt || item.publishDate || item.createdAt;
  const keywords = getKeywords(item);

  return (
    <>
      <JsonLd data={item.schema_json || item.schemaJson || schemaFor(item, kind)} />
      <article className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: kind === "reports" ? "Reports" : kind === "news" ? "News" : "Contents", url: `${site.url}/${kind}` },
              { name: item.title, url: getCanonical(item, kind) },
            ]}
          />

          <header className="mt-6 max-w-4xl">
            <p className="text-accent text-xs font-black tracking-[.14em] uppercase mb-3">
              {kind === "reports" ? "Report" : kind === "news" ? "News" : "Article"}
            </p>
            <h1 className="font-serif text-4xl md:text-5xl leading-tight text-slate-950 dark:text-white">
              {getTitle(item)}
            </h1>
            {getDescription(item) && (
              <p className="mt-4 text-lg leading-8 text-slate-600 dark:text-slate-300">
                {getDescription(item)}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3 text-xs font-bold uppercase tracking-widest text-slate-500">
              {publishDate && <time dateTime={new Date(publishDate).toISOString()}>{new Date(publishDate).toLocaleDateString()}</time>}
              <span>{readingTime} min read</span>
              {item.location && <span>{item.location}</span>}
            </div>
          </header>

          {image && (
            <figure className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <ImageWithBlur src={image} alt={getImageAlt(item)} className="aspect-[16/9] w-full object-cover" />
              {(item.heroImage?.caption || item.imageCaption) && (
                <figcaption className="px-4 py-3 text-sm text-slate-500">
                  {item.heroImage?.caption || item.imageCaption}
                </figcaption>
              )}
            </figure>
          )}

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div
              className="prose prose-slate max-w-none dark:prose-invert prose-img:rounded-xl"
              dangerouslySetInnerHTML={{ __html: html || `<p>${getDescription(item)}</p>` }}
            />
            <aside className="space-y-5">
              {keywords.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-sm font-black uppercase tracking-widest text-slate-500">Keywords</h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {keywords.slice(0, 12).map((keyword) => (
                      <span key={keyword} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      </article>
    </>
  );
}
