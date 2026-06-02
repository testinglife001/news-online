export function buildPageMeta(doc = {}) {
  const title = doc.seoTitle || doc.seo_title || doc.metaTitle || doc.meta_title || doc.title || "";
  const description = doc.metaDescription || doc.meta_description || doc.excerpt || doc.shortSummary || doc.short_summary || "";
  const keywords = [...(doc.metaKeywords || doc.meta_keywords || []), ...(doc.keywords || []), ...(doc.tags || [])].filter(Boolean);
  const canonical = doc.canonicalUrl || doc.canonical_url || doc.url || "";
  const image = doc.ogImage || doc.og_image || doc.featuredImage || "";

  return {
    title,
    description,
    keywords,
    canonical,
    robots: {
      index: doc.robotsIndex ?? doc.robots_index ?? true,
      follow: doc.robotsFollow ?? doc.robots_follow ?? true,
    },
    openGraph: {
      title: doc.ogTitle || doc.og_title || title,
      description: doc.ogDescription || doc.og_description || description,
      image,
      type: doc.ogType || doc.og_type || "article",
      url: doc.ogUrl || doc.og_url || canonical,
    },
    twitter: {
      card: doc.twitterCardType || doc.twitter_card_type || "summary_large_image",
      title: doc.twitterTitle || doc.twitter_title || title,
      description: doc.twitterDescription || doc.twitter_description || description,
      image: doc.twitterImage || doc.twitter_image || image,
    },
  };
}
