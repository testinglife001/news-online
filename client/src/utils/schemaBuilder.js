export function buildArticleSchema(article = {}, site = {}) {
  const canonical = article.canonicalUrl || article.canonical_url || article.url;
  return {
    "@context": "https://schema.org",
    "@type": article.schemaType || article.schema_type || "Article",
    headline: article.seoTitle || article.seo_title || article.title,
    description: article.metaDescription || article.meta_description || article.excerpt,
    image: article.ogImage || article.og_image,
    author: article.author ? { "@type": "Person", name: typeof article.author === "string" ? article.author : article.author.name } : undefined,
    publisher: {
      "@type": "Organization",
      name: article.publisher || site.name || "News Online",
      logo: site.logo ? { "@type": "ImageObject", url: site.logo } : undefined,
    },
    datePublished: article.publishedAt || article.published_at || article.publishDate,
    dateModified: article.updatedAt || article.updated_at || article.lastModified,
    url: canonical,
    mainEntityOfPage: canonical ? { "@type": "WebPage", "@id": canonical } : undefined,
    keywords: [...(article.keywords || []), ...(article.metaKeywords || article.meta_keywords || [])].join(", "),
    inLanguage: article.language || "en",
    articleBody: article.excerpt || article.plainText || article.plain_text,
  };
}

export function buildFAQSchema(items = []) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
