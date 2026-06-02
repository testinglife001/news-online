function removeEmpty(value) {
  if (Array.isArray(value)) return value.map(removeEmpty).filter((item) => item !== undefined);
  if (value && typeof value === "object") {
    const entries = Object.entries(value)
      .map(([key, item]) => [key, removeEmpty(item)])
      .filter(([, item]) => item !== undefined && item !== "" && !(Array.isArray(item) && item.length === 0));
    return Object.fromEntries(entries);
  }
  return value == null ? undefined : value;
}

function baseUrl(site = {}) {
  return String(site.url || process.env.BASE_URL || process.env.SITE_URL || process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
}

function absoluteUrl(value, site = {}) {
  if (!value) return undefined;
  if (/^https?:\/\//i.test(String(value))) return value;
  const base = baseUrl(site);
  return base ? `${base}/${String(value).replace(/^\//, "")}` : value;
}

function personName(author) {
  if (!author) return undefined;
  if (typeof author === "string") return author;
  return author.name || author.fullName || author.displayName || author.username;
}

function buildOrganizationSchema(org = {}) {
  const site = {
    name: org.name || org.publisher || process.env.SITE_NAME || process.env.DEFAULT_ORGANIZATION,
    url: org.url || process.env.SITE_URL || process.env.BASE_URL,
    logo: org.logo || org.logo_url || process.env.SITE_LOGO_URL,
    sameAs: org.sameAs || org.same_as,
  };

  return removeEmpty({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: site.url,
    logo: site.logo && { "@type": "ImageObject", url: absoluteUrl(site.logo, site) },
    sameAs: site.sameAs,
  });
}

function buildPersonSchema(author = {}) {
  const name = personName(author);
  return removeEmpty({
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    url: author.url || author.profile_url,
    image: author.image || author.avatar,
    description: author.description || author.bio || author.author_bio,
    jobTitle: author.jobTitle || author.job_title,
    sameAs: author.sameAs || author.same_as,
  });
}

function buildArticleSchema(content = {}, site = {}) {
  const canonical = content.canonicalUrl || content.canonical_url || content.url;
  const images = [
    content.ogImage || content.og_image,
    content.heroImage?.cloudinary_secure_url || content.heroImage?.image_url || content.heroImage?.url,
    ...(content.inlineImages || []).map((image) => image.cloudinary_secure_url || image.image_url || image.url),
  ].filter(Boolean);

  return removeEmpty({
    "@context": "https://schema.org",
    "@type": content.schemaType || content.schema_type || "Article",
    headline: content.seoTitle || content.seo_title || content.meta_title || content.title,
    description: content.metaDescription || content.meta_description || content.summary || content.excerpt,
    image: images.length
      ? images.map((url) => ({
          "@type": "ImageObject",
          url: absoluteUrl(url, site),
          width: 1200,
          height: 630,
        }))
      : undefined,
    datePublished: content.publishedAt || content.published_at || content.publish_date,
    dateModified: content.updatedAt || content.updated_at,
    author: content.author && {
      "@type": "Person",
      name: personName(content.author) || content.author,
      description: content.author_bio,
    },
    publisher: (content.publisher || site.name || process.env.SITE_NAME) && {
      "@type": "Organization",
      name: content.publisher || site.name || process.env.SITE_NAME,
      url: site.url || process.env.SITE_URL || process.env.BASE_URL,
      logo: (site.logo || process.env.SITE_LOGO_URL) && {
        "@type": "ImageObject",
        url: absoluteUrl(site.logo || process.env.SITE_LOGO_URL, site),
      },
    },
    mainEntityOfPage: canonical && { "@type": "WebPage", "@id": canonical },
    url: canonical,
    keywords: [
      ...(content.metaKeywords || content.meta_keywords || []),
      ...(content.keywords || []),
      ...(content.entityKeywords || content.entity_keywords || []),
    ].join(", "),
    inLanguage: content.language || process.env.DEFAULT_LANGUAGE || "en",
    articleBody: content.plain_text,
  });
}

function buildNewsSchema(content = {}, site = {}) {
  return removeEmpty({
    ...buildArticleSchema({ ...content, schema_type: "NewsArticle" }, site),
    dateline: [content.city, content.country].filter(Boolean).join(", "),
  });
}

function buildReportSchema(content = {}, site = {}) {
  return removeEmpty({
    ...buildArticleSchema({ ...content, schema_type: "Report" }, site),
    about: (content.topic_entities || []).map((item) => ({
      "@type": "Thing",
      name: typeof item === "string" ? item : item.name,
      description: typeof item === "string" ? undefined : item.description,
      sameAs: typeof item === "string" ? undefined : item.same_as || item.sameAs,
    })),
  });
}

function buildImageObjectSchema(image = {}) {
  const contentUrl = image.cloudinary_secure_url || image.secureUrl || image.image_url || image.url;
  const thumbnailUrl = image.thumbnail_url || image.webp_url || image.avif_url;
  return removeEmpty({
    "@context": "https://schema.org",
    "@type": "ImageObject",
    contentUrl,
    url: contentUrl,
    thumbnailUrl,
    thumbnail: thumbnailUrl && { "@type": "ImageObject", url: thumbnailUrl },
    name: image.title || image.headline || image.altText || image.alt_text || image.alt,
    headline: image.headline,
    description: image.description || image.caption || image.altText || image.alt_text || image.alt,
    caption: image.caption,
    creditText: image.creator || image.author,
    author: (image.author || image.creator) && { "@type": "Person", name: image.author || image.creator },
    creator: image.creator && { "@type": "Person", name: image.creator },
    copyrightHolder: (image.copyrightOwner || image.copyright_owner) && {
      "@type": "Organization",
      name: image.copyrightOwner || image.copyright_owner,
    },
    license: image.license_url,
    acquireLicensePage: image.copyright_url,
    width: image.width || image.dimensions?.width,
    height: image.height || image.dimensions?.height,
    encodingFormat: image.mime_type,
    keywords: [...(image.keywords || []), ...(image.tags || [])].join(", "),
    contentLocation: (image.city || image.country) && {
      "@type": "Place",
      name: [image.locality, image.city, image.country].filter(Boolean).join(", "),
      geo:
        image.latitude != null && image.longitude != null
          ? { "@type": "GeoCoordinates", latitude: image.latitude, longitude: image.longitude }
          : undefined,
    },
  });
}

function buildBreadcrumbSchema(items = [], site = {}) {
  return removeEmpty({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.url || item.path, site),
    })),
  });
}

function buildFAQSchema(faqs = []) {
  return removeEmpty({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  });
}

function withoutContext(schema = {}) {
  const { "@context": _context, ...rest } = schema;
  return rest;
}

function buildSchemaGraph(schemas = []) {
  const graph = schemas.filter(Boolean).map(withoutContext);
  if (graph.length === 1) {
    return removeEmpty({
      "@context": "https://schema.org",
      ...graph[0],
    });
  }

  return removeEmpty({
    "@context": "https://schema.org",
    "@graph": graph,
  });
}

module.exports = {
  buildArticleSchema,
  buildBreadcrumbSchema,
  buildFAQSchema,
  buildImageObjectSchema,
  buildNewsSchema,
  buildOrganizationSchema,
  buildPersonSchema,
  buildReportSchema,
  buildSchemaGraph,
};
