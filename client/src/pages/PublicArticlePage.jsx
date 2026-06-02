import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, CalendarDays, Clock3, Eye, MapPin, Newspaper, Share2 } from "lucide-react";
import { base_url } from "../config/config";
import { blocksToHtml } from "../utils/blocksToHtml";
import { readEditorPublicPreview } from "../utils/editorPublicPreview";
import { CMSPublicNavigation } from "../components/cms/CMSPublicPreview";
import SeoHead from "../components/seo/SeoHead";

const fallbackImage =
  "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1400&q=80";

const formatDate = (value) => {
  if (!value) return "Recently published";
  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
};

const stripHtml = (value = "") => String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const getHtml = (article) => {
  if (article?.body) return article.body;
  if (article?.richText) return article.richText;
  return blocksToHtml(article?.blocks || []);
};

const normalizeTags = (tags = []) =>
  tags
    .map((tag) => (typeof tag === "object" ? tag.name || tag.slug : tag))
    .filter(Boolean);

export default function PublicArticlePage({ type = "report", previewMode = false }) {
  const { slug } = useParams();
  const [article, setArticle] = useState(null);
  const [navConfig, setNavConfig] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    if (previewMode) {
      const preview = readEditorPublicPreview(type);

      axios
        .get(`${base_url}/api/cms/navigation/public?location=header`)
        .then((res) => {
          if (mounted) setNavConfig(res.data);
        })
        .catch(() => {
          if (mounted) setNavConfig(null);
        })
        .finally(() => {
          if (!mounted) return;
          if (preview?.article) {
            setArticle({
              ...preview.article,
              isPreviewDraft: true,
              previewSavedAt: preview.savedAt,
            });
            setRelated([]);
          } else {
            setArticle(null);
            setError("No unsaved editor preview was found. Return to the editor and open public preview again.");
          }
          setLoading(false);
        });

      return () => {
        mounted = false;
      };
    }

    const articleUrl = type === "news" ? `${base_url}/api/news/public/${slug}` : `${base_url}/api/reports/${slug}`;

    Promise.allSettled([
      axios.get(articleUrl),
      axios.get(`${base_url}/api/cms/navigation/public?location=header`),
      axios.get(`${base_url}/api/reports/approved`),
      axios.get(`${base_url}/api/news/public`),
    ])
      .then(([articleRes, navRes, reportsRes, newsRes]) => {
        if (!mounted) return;
        if (articleRes.status !== "fulfilled") {
          setError(articleRes.reason?.response?.data?.message || "Article not found.");
          return;
        }

        const current = articleRes.value.data;
        const reports = reportsRes.status === "fulfilled" && Array.isArray(reportsRes.value.data) ? reportsRes.value.data : [];
        const news = newsRes.status === "fulfilled" && Array.isArray(newsRes.value.data) ? newsRes.value.data : [];
        const pool = [...reports.map((item) => ({ ...item, source: "Report" })), ...news.map((item) => ({ ...item, source: "News" }))];
        const categoryId = current.category?._id || current.category;

        setArticle(current);
        setNavConfig(navRes.status === "fulfilled" ? navRes.value.data : null);
        setRelated(
          pool
            .filter((item) => item.slug !== current.slug)
            .filter((item) => {
              const itemCategoryId = item.category?._id || item.category;
              return categoryId && itemCategoryId && String(itemCategoryId) === String(categoryId);
            })
            .slice(0, 4)
        );
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.response?.data?.message || "Failed to load article.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [previewMode, slug, type]);

  const html = useMemo(() => getHtml(article), [article]);
  const plainText = useMemo(() => stripHtml(html), [html]);
  const category = article?.category?.name || "General";
  const subCategory = article?.subCategory?.name || "";
  const imageUrl = article?.heroImage?.url || article?.inlineImages?.[0]?.url || fallbackImage;
  const imageAlt = article?.seo?.imageAlt || article?.heroImage?.alt_text || article?.heroImage?.alt || article?.title || "";
  const tags = normalizeTags(article?.tags || []);
  const readingTime = article?.readingTime || Math.max(1, Math.ceil((plainText.split(/\s+/).filter(Boolean).length || 1) / 200));
  const canonicalUrl = article?.seo?.canonicalUrl || (article?.slug ? `${window.location.origin}/${type === "news" ? "news" : "reports"}/${article.slug}` : "");
  const schemaData = useMemo(() => {
    if (!article) return null;
    if (article.schema_json || article.schemaJson) return article.schema_json || article.schemaJson;
    const seo = article.seo || {};
    return {
      "@context": "https://schema.org",
      "@type": seo.schemaType || (type === "news" ? "NewsArticle" : "ReportageNewsArticle"),
      headline: seo.metaTitle || article.title,
      description: seo.metaDescription || article.summary,
      image: imageUrl ? [{ "@type": "ImageObject", url: imageUrl, width: 1200, height: 630 }] : undefined,
      datePublished: article.publishedAt || article.publishDate || article.createdAt,
      dateModified: article.updatedAt || article.publishedAt || article.createdAt,
      articleSection: seo.articleSection || category,
      keywords: [...(seo.keywords || []), ...(seo.targetKeywords || []), ...tags].filter(Boolean).join(", "),
      author: {
        "@type": "Person",
        name: seo.authorName || article.author?.name || "News Online Staff",
      },
      publisher: {
        "@type": "Organization",
        name: seo.publisherName || "News Online",
        logo: seo.publisherLogo
          ? {
              "@type": "ImageObject",
              url: seo.publisherLogo,
            }
          : undefined,
      },
      mainEntityOfPage: { "@type": "WebPage", "@id": canonicalUrl },
      url: canonicalUrl,
      inLanguage: article.language || seo.language || "en",
    };
  }, [article, canonicalUrl, category, imageUrl, tags, type]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <CMSPublicNavigation config={navConfig} />
        <div className="mx-auto max-w-4xl px-4 py-16 md:px-6">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-sm font-semibold text-slate-300">
            {previewMode ? "Loading unsaved public preview..." : "Loading public article..."}
          </div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <CMSPublicNavigation config={navConfig} />
        <div className="mx-auto max-w-4xl px-4 py-16 md:px-6">
          <div className="rounded-3xl border border-rose-200/20 bg-rose-400/10 p-8 text-rose-100">
            <p className="font-news-serif text-3xl">Article unavailable</p>
            <p className="mt-2 text-sm text-rose-100/80">{error || "This public article could not be found."}</p>
            <Link to="/portal" className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-bold text-white hover:bg-white/10">
              <ArrowLeft size={16} />
              Back to homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-news-sans">
      <SeoHead
        doc={{
          ...article,
          canonical_url: canonicalUrl,
          og_image: article?.seo?.ogImage || imageUrl,
          og_image_alt: article?.seo?.ogImageAlt || imageAlt,
          twitter_image: article?.seo?.ogImage || imageUrl,
        }}
        schema={schemaData}
        id="editor-article-jsonld"
      />
      <CMSPublicNavigation config={navConfig} />

      {previewMode && (
        <div className="border-b border-amber-200/20 bg-amber-300/10 px-4 py-3 text-center text-xs font-black uppercase tracking-[0.22em] text-amber-100">
          Draft Preview: this page is generated from unsaved editor state and is not visible to public visitors.
          {article.previewSavedAt ? ` Generated ${formatDate(article.previewSavedAt)}.` : ""}
        </div>
      )}

      <article>
        <section className="relative overflow-hidden border-b border-white/10">
          <img src={imageUrl} alt={imageAlt} className="absolute inset-0 h-full w-full object-cover opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-950/80 to-slate-900/35 backdrop-blur-[8px]" />
          <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 md:px-6 lg:py-20">
            <Link to="/portal" className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-black uppercase tracking-widest text-slate-200 hover:border-amber-200/50 hover:text-amber-100">
              <ArrowLeft size={14} />
              Back to Portal
            </Link>
            <div className="mt-8 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-amber-200/40 bg-amber-200/10 px-3 py-1 text-xs font-black uppercase tracking-widest text-amber-100">
                {type === "news" ? "News" : "Report"}
              </span>
              {previewMode && (
                <span className="rounded-full border border-sky-200/40 bg-sky-300/15 px-3 py-1 text-xs font-black uppercase tracking-widest text-sky-100">
                  Draft Preview
                </span>
              )}
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-slate-200">
                {category}
              </span>
              {subCategory && (
                <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-slate-200">
                  {subCategory}
                </span>
              )}
              {article.isLive && (
                <span className="rounded-full border border-rose-200/40 bg-rose-400/15 px-3 py-1 text-xs font-black uppercase tracking-widest text-rose-100">
                  Live
                </span>
              )}
            </div>
            <h1 className="mt-5 max-w-5xl font-news-serif text-4xl font-black leading-tight text-white md:text-6xl">
              {article.title}
            </h1>
            {(article.subtitle || article.summary) && (
              <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-200 md:text-xl">
                {article.subtitle || article.summary}
              </p>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-4 text-xs font-bold uppercase tracking-widest text-slate-300">
              <span className="inline-flex items-center gap-2"><CalendarDays size={15} />{formatDate(article.publishedAt || article.publishDate || article.createdAt)}</span>
              <span className="inline-flex items-center gap-2"><Clock3 size={15} />{readingTime} min read</span>
              <span className="inline-flex items-center gap-2"><Eye size={15} />{Number(article.views || 0).toLocaleString()} views</span>
              <span className="inline-flex items-center gap-2"><MapPin size={15} />{article.location || "Global"}</span>
            </div>
          </div>
        </section>

        <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:px-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/70 shadow-2xl shadow-slate-950/30">
            <img src={imageUrl} alt={imageAlt} className="h-[260px] w-full object-cover md:h-[420px]" />
            {article.heroImage?.caption && (
              <p className="border-b border-white/10 px-6 py-3 text-xs text-slate-400">{article.heroImage.caption}</p>
            )}
            <div className="mx-auto max-w-3xl px-6 py-8 md:px-10">
              {article.summary && article.subtitle && (
                <p className="mb-8 border-l-4 border-amber-200 pl-5 text-lg leading-8 text-slate-200">
                  {article.summary}
                </p>
              )}
              <div
                className="prose prose-invert max-w-none prose-headings:font-news-serif prose-p:text-slate-200 prose-p:leading-8 prose-a:text-amber-200 prose-img:rounded-2xl prose-figure:my-8 prose-figcaption:text-center prose-blockquote:border-amber-200 prose-blockquote:text-slate-200"
                dangerouslySetInnerHTML={{ __html: html || "<p>No body content available.</p>" }}
              />
            </div>
          </div>

          <aside className="space-y-5">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 shadow-xl">
              <p className="text-xs font-black uppercase tracking-[0.26em] text-slate-500">Article Tools</p>
              <button type="button" className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200/40 bg-amber-200/10 px-4 py-3 text-sm font-black text-amber-100">
                <Share2 size={16} />
                Share Story
              </button>
              <div className="mt-5 grid grid-cols-2 gap-3 text-center">
                <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-3">
                  <p className="text-xl font-black text-white">{readingTime}</p>
                  <p className="text-[10px] uppercase tracking-widest text-slate-500">Minutes</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-3">
                  <p className="text-xl font-black text-white">{Number(article.views || 0).toLocaleString()}</p>
                  <p className="text-[10px] uppercase tracking-widest text-slate-500">Views</p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 shadow-xl">
              <p className="text-xs font-black uppercase tracking-[0.26em] text-slate-500">Tags</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {(tags.length ? tags : [category]).map((tag) => (
                  <span key={tag} className="rounded-full border border-white/15 bg-slate-950/50 px-3 py-1 text-xs font-bold text-slate-200">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 shadow-xl">
              <p className="text-xs font-black uppercase tracking-[0.26em] text-slate-500">Related</p>
              <div className="mt-4 space-y-3">
                {related.length ? related.map((item) => (
                  <Link
                    key={item._id}
                    to={`/${item.source === "News" ? "news" : "reports"}/${item.slug}`}
                    className="block rounded-2xl border border-white/10 bg-slate-950/45 p-3 transition hover:border-amber-200/40 hover:bg-slate-950"
                  >
                    <p className="text-[10px] font-black uppercase tracking-widest text-amber-100">{item.source}</p>
                    <p className="mt-1 line-clamp-2 text-sm font-bold text-white">{item.title}</p>
                  </Link>
                )) : (
                  <div className="rounded-2xl border border-white/10 bg-slate-950/45 p-4 text-center text-sm text-slate-400">
                    <Newspaper className="mx-auto mb-2" size={22} />
                    No related published content yet.
                  </div>
                )}
              </div>
            </div>
          </aside>
        </main>
      </article>
    </div>
  );
}
