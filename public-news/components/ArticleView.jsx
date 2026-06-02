"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import JsonLd from "./JsonLd";
import { itemImage } from "./Card";
import Breadcrumb from "./ui/Breadcrumb";
import ImageWithBlur from "./ui/ImageWithBlur";
import ImageLightbox from "./ui/ImageLightbox";
import TrendingWidget from "./ui/TrendingWidget";
import CommentsSection from "./ui/CommentsSection";
import BookmarkButton from "./ui/BookmarkButton";
import ShareButtons from "./ui/ShareButtons";
import RelatedArticles from "./ui/RelatedArticles";
import ReadingHistory from "./ui/ReadingHistory";
import ArticleReactions from "./ui/ArticleReactions";
import TableOfContents from "./ui/TableOfContents";
import ImageGallery from "./ui/ImageGallery";
import ScrollProgress from "./ui/ScrollProgress";
import { addToHistory } from "./ui/ReadingHistory";
import { buildBreadcrumbSchema, buildImageSchemasForContent, graph } from "@/lib/schema";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const FONT_KEY = "news-font-size";
const READER_KEY = "news-reading-mode";

function getFontSize() {
  if (typeof window === "undefined") return "md";
  try { return localStorage.getItem(FONT_KEY) || "md"; } catch { return "md"; }
}

function getReadingMode() {
  if (typeof window === "undefined") return false;
  try { return localStorage.getItem(READER_KEY) === "true"; } catch { return false; }
}

function formatDate(value) {
  if (!value) return "Recently published";
  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function html(content = {}) {
  return (
    content.content_html ||
    content.richText ||
    content.body ||
    content.content ||
    "<p>No body content available.</p>"
  );
}

function extractInlineImages(item) {
  const images = [];
  if (item.heroImage?.url || item.heroImage?.cloudinary_secure_url) {
    images.push({ url: item.heroImage.cloudinary_secure_url || item.heroImage.url, alt: item.heroImage.alt || item.title });
  }
  if (item.inlineImages) {
    for (const img of item.inlineImages) {
      if (img.url || img.cloudinary_secure_url) {
        images.push({ url: img.cloudinary_secure_url || img.url, alt: img.alt || "" });
      }
    }
  }
  const bodyHtml = html(item);
  const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  let match;
  while ((match = imgRegex.exec(bodyHtml)) !== null) {
    const src = match[1];
    if (!images.some((i) => i.url === src)) {
      images.push({ url: src, alt: "" });
    }
  }
  return images;
}

export default function ArticleView({ item, type, schema, related = [] }) {
  const [progress, setProgress] = useState(0);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [galleryImages, setGalleryImages] = useState(null);
  const [readingMode, setReadingMode] = useState(false);
  const [fontSize, setFontSize] = useState("md");
  const [showShareBar, setShowShareBar] = useState(false);

  useEffect(() => {
    setReadingMode(getReadingMode());
    setFontSize(getFontSize());
  }, []);

  useEffect(() => {
    addToHistory(item);
  }, [item]);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min((scrollTop / docHeight) * 100, 100) : 0);
      setShowShareBar(scrollTop > 400);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggleReadingMode = useCallback(() => {
    setReadingMode((prev) => {
      const next = !prev;
      try { localStorage.setItem(READER_KEY, String(next)); } catch {}
      return next;
    });
  }, []);

  const changeFontSize = useCallback((size) => {
    setFontSize(size);
    try { localStorage.setItem(FONT_KEY, size); } catch {}
  }, []);

  const image = itemImage(item);
  const canonical = `${site.url}/${type}/${item.slug}`;
  const breadcrumb = buildBreadcrumbSchema([
    { name: "Home", url: site.url },
    {
      name: type === "news" ? "News" : type === "reports" ? "Reports" : "Contents",
      url: `${site.url}/${type}`,
    },
    { name: item.title, url: canonical },
  ]);
  const imageSchemas = buildImageSchemasForContent({
    ...item,
    heroImage: { ...(item.heroImage || {}), image_url: image, title: item.title },
  });

  const shareUrl = typeof window !== "undefined" ? window.location.href : canonical;

  return (
    <>
      <JsonLd data={graph(schema, breadcrumb, ...imageSchemas)} />

      <ScrollProgress />

      <article className="py-9 pb-14">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              {
                name: type === "news" ? "News" : type === "reports" ? "Reports" : "Contents",
                url: `${site.url}/${type}`,
              },
              { name: item.title, url: canonical },
            ]}
          />

          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <button
              onClick={toggleReadingMode}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all",
                readingMode
                  ? "bg-accent text-white border-accent"
                  : "bg-paper text-muted border-line hover:border-accent/30"
              )}
              title="Toggle reading mode"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              {readingMode ? "Reading" : "Read"}
            </button>

            <div className="flex items-center gap-0.5 border border-line rounded-full overflow-hidden">
              {["sm", "md", "lg"].map((size) => (
                <button
                  key={size}
                  onClick={() => changeFontSize(size)}
                  className={cn(
                    "px-2.5 py-1.5 text-xs font-bold transition-colors",
                    fontSize === size
                      ? "bg-ink text-paper"
                      : "text-muted hover:text-ink bg-paper"
                  )}
                  title={`${size === "sm" ? "Small" : size === "md" ? "Medium" : "Large"} text`}
                >
                  {size === "sm" ? "A" : size === "md" ? "A" : "A"}
                </button>
              ))}
            </div>
          </div>

          <div className={cn("grid grid-cols-1 gap-8", readingMode ? "" : "lg:grid-cols-[1fr_330px]")}>
            <main className={cn("relative", readingMode && "max-w-[720px] mx-auto")}>
              <p className="text-accent text-xs font-black tracking-[.12em] uppercase mb-[10px]">
                {type}
              </p>
              <h1 className={cn(
                "font-serif leading-[1] mb-4 m-0",
                readingMode ? "text-[clamp(32px,5vw,52px)] text-center" : "text-[clamp(36px,6vw,66px)]"
              )}>
                {item.title}
              </h1>
              <p className="text-muted text-lg leading-relaxed m-0">
                {item.summary || item.excerpt || item.meta_description}
              </p>
              <div className="flex flex-wrap gap-2.5 mt-4">
                <span className="inline-flex items-center border border-line rounded-full px-2.5 py-1 text-muted text-xs font-bold bg-paper">
                  {formatDate(
                    item.published_at || item.publishedAt || item.publishDate || item.createdAt
                  )}
                </span>
                <span className="inline-flex items-center border border-line rounded-full px-2.5 py-1 text-muted text-xs font-bold bg-paper">
                  {item.category?.name || item.category || "General"}
                </span>
                {item.readingTime && (
                  <span className="inline-flex items-center border border-line rounded-full px-2.5 py-1 text-muted text-xs font-bold bg-paper">
                    {item.readingTime} min read
                  </span>
                )}
              </div>
              <button
                onClick={() => setLightboxSrc(image)}
                className="block w-full text-left cursor-zoom-in"
              >
              <ImageWithBlur
                src={image}
                alt={item.heroImage?.alt_text || item.heroImage?.alt || item.title}
                aspectRatio="auto"
                className="max-h-[560px]"
                wrapperClassName="my-7 rounded w-full"
              />
              </button>
              {item.heroImage?.caption && (
                <p className="text-muted text-xs font-bold mt-0 mb-7">
                  {item.heroImage.caption}
                </p>
              )}
              {!readingMode && (() => {
                const images = extractInlineImages(item);
                return images.length > 1 && (
                  <button
                    onClick={() => setGalleryImages(images)}
                    className="mb-6 inline-flex items-center gap-1.5 px-3 py-1.5 border border-line rounded-full text-xs font-bold text-muted hover:text-accent hover:border-accent/30 transition-colors bg-paper"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    View all {images.length} images
                  </button>
                );
              })()}
              <div
                className={cn("article-body", fontSize !== "md" && `body-${fontSize}`, readingMode && "reading-mode")}
                dangerouslySetInnerHTML={{ __html: html(item) }}
              />

              {item.tags?.length > 0 && (
                <div className="mt-10 pt-6 border-t border-line">
                  <div className="flex items-baseline gap-2 border-b border-line pb-2 mb-3">
                    <span className="w-1 h-3.5 bg-accent rounded-full shrink-0" />
                    <h3 className="font-bold text-sm uppercase tracking-widest text-ink m-0">
                      Tags
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(item.tags || []).map((tag) => {
                      const tagName = typeof tag === "string" ? tag : tag.name || tag.slug;
                      return (
                        <Link
                          key={tagName}
                          href={`/tags/${encodeURIComponent(tagName)}`}
                          className="inline-flex items-center px-3 py-1.5 border border-line rounded-full text-xs font-bold text-muted hover:text-accent hover:border-accent/30 transition-colors bg-paper"
                        >
                          {tagName}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {item.author && (
                <div className="mt-8 p-6 bg-soft rounded-lg border border-line">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center text-accent font-bold text-lg shrink-0">
                      {(item.author.name || item.author || "A").charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-ink">
                        {item.author.name || item.author || "Author"}
                      </p>
                      {item.author.bio && (
                        <p className="text-muted text-sm mt-1">{item.author.bio}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <ArticleReactions slug={item.slug} />

              <CommentsSection slug={item.slug} title={item.title} />
            </main>

            {!readingMode && (
              <aside className="lg:border-l border-line lg:pl-6">
                <div className="lg:sticky lg:top-20 space-y-8">
                  <TableOfContents html={html(item)} />
                  <TrendingWidget items={related} />
                  <ReadingHistory />
                  <div>
                    <div className="flex items-baseline gap-2.5 border-b-2 border-ink pb-2.5 mb-4">
                      <span className="w-1 h-4 bg-accent rounded-full shrink-0" />
                      <h2 className="font-serif text-xl m-0">
                        Share
                      </h2>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <ShareButtons url={shareUrl} title={item.title} />
                      <BookmarkButton item={item} />
                    </div>
                  </div>

                  <RelatedArticles current={item} items={related} />

                  <div>
                    <div className="flex items-baseline gap-2.5 border-b-2 border-ink pb-2.5 mb-4">
                      <span className="w-1 h-4 bg-accent rounded-full shrink-0" />
                      <h2 className="font-serif text-xl m-0">
                        Explore
                      </h2>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { href: "/news", label: "News" },
                        { href: "/reports", label: "Reports" },
                        { href: "/contents", label: "Contents" },
                        { href: "/tags", label: "Tags" },
                      ].map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          className="inline-flex items-center border border-line rounded-full px-3 py-1.5 text-xs font-bold text-muted hover:text-accent hover:border-accent/30 transition-colors bg-paper"
                        >
                          {link.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </aside>
            )}
          </div>

          {/* Floating share bar */}
          <div
            className={cn(
              "fixed left-4 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col items-center gap-3 transition-all duration-300",
              showShareBar ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-4 pointer-events-none"
            )}
          >
            <div className="flex flex-col items-center gap-3 bg-paper border border-line rounded-xl px-2.5 py-3 shadow-md">
              <ShareButtons url={shareUrl} title={item.title} />
            </div>
          </div>
        </div>
      </article>
      {lightboxSrc && (
        <ImageLightbox
          src={lightboxSrc}
          alt={item.heroImage?.alt_text || item.heroImage?.alt || item.title}
          onClose={() => setLightboxSrc(null)}
        />
      )}
      {galleryImages && (
        <ImageGallery
          images={galleryImages}
          onClose={() => setGalleryImages(null)}
        />
      )}
    </>
  );
}
