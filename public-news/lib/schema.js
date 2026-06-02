import { site } from "./site";

function removeEmpty(value) {
  if (Array.isArray(value)) {
    const items = value.map(removeEmpty).filter((item) => item !== undefined);
    return items.length ? items : undefined;
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value)
      .map(([key, item]) => [key, removeEmpty(item)])
      .filter(([, item]) => item !== undefined && item !== "" && !(Array.isArray(item) && item.length === 0));
    return entries.length ? Object.fromEntries(entries) : undefined;
  }
  return value == null ? undefined : value;
}

function personName(author) {
  if (!author) return undefined;
  if (typeof author === "string") return author;
  return author.name || author.email || undefined;
}

function imageUrl(content = {}) {
  return (
    content.og_image ||
    content.heroImage?.cloudinary_secure_url ||
    content.heroImage?.image_url ||
    content.heroImage?.url ||
    content.inlineImages?.[0]?.cloudinary_secure_url ||
    content.inlineImages?.[0]?.image_url ||
    content.inlineImages?.[0]?.url
  );
}

function canonicalUrl(content = {}, type) {
  const raw = content.canonicalUrl || content.canonical_url || content.seo?.canonicalUrl || content.url;
  if (raw) return raw;
  if (!content.slug || !type) return undefined;
  return `${site.url}/${type}/${content.slug}`;
}

function keywords(content = {}) {
  return [
    ...(content.meta_keywords || []),
    ...(content.entity_keywords || []),
    ...(content.semantic_keywords || []),
    ...(content.tags || []).map((tag) => (typeof tag === "string" ? tag : tag.name || tag.slug))
  ].filter(Boolean).join(", ");
}

export function contentImages(content = {}) {
  const images = [
    content.heroImage,
    ...(content.inlineImages || []),
    ...(content.images || [])
  ].filter(Boolean);

  if (!images.length && imageUrl(content)) {
    images.push({ image_url: imageUrl(content), title: content.title, alt_text: content.title });
  }

  return images;
}

export function buildOrganizationSchema(org = site) {
  return removeEmpty({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: org.name || org.publisher,
    url: org.url,
    logo: org.logo && { "@type": "ImageObject", url: org.logo },
    sameAs: org.sameAs
  });
}

export function buildArticleSchema(content = {}, siteInfo = site) {
  const canonical = canonicalUrl(content, content.kind);
  return removeEmpty({
    "@context": "https://schema.org",
    "@type": content.schema_type || content.seo?.schemaType || "Article",
    headline: content.seo_title || content.meta_title || content.seo?.metaTitle || content.title,
    alternativeHeadline: content.subtitle,
    description: content.meta_description || content.seo?.metaDescription || content.summary || content.excerpt,
    image: imageUrl(content) ? [imageUrl(content)] : undefined,
    datePublished: content.published_at || content.publishedAt || content.publishDate || content.createdAt,
    dateModified: content.updatedAt,
    author: personName(content.author) && {
      "@type": "Person",
      name: personName(content.author),
      description: content.author_bio || content.author?.bio
    },
    publisher: {
      "@type": "Organization",
      name: content.publisher || content.seo?.publisherName || siteInfo.name,
      url: siteInfo.url,
      logo: (content.seo?.publisherLogo || siteInfo.logo) && {
        "@type": "ImageObject",
        url: content.seo?.publisherLogo || siteInfo.logo
      }
    },
    mainEntityOfPage: canonical && { "@type": "WebPage", "@id": canonical },
    url: canonical,
    articleSection: content.category?.name || content.category || content.seo?.articleSection,
    keywords: keywords(content),
    inLanguage: content.language || "en",
    articleBody: content.plain_text
  });
}

export function buildNewsSchema(content = {}, siteInfo = site) {
  return removeEmpty({
    ...buildArticleSchema({ ...content, schema_type: "NewsArticle" }, siteInfo),
    dateline: [content.city, content.country].filter(Boolean).join(", ")
  });
}

export function buildReportSchema(content = {}, siteInfo = site) {
  return removeEmpty({
    ...buildArticleSchema({ ...content, schema_type: "Report" }, siteInfo),
    about: (content.topic_entities || content.topics || []).map((item) => ({
      "@type": "Thing",
      name: typeof item === "string" ? item : item.name
    }))
  });
}

export function buildAuthorSchema(author = {}) {
  return removeEmpty({
    "@context": "https://schema.org",
    "@type": "Person",
    name: author.name,
    description: author.bio,
    image: author.image || undefined,
  });
}

export function buildImageObjectSchema(image = {}) {
  const contentUrl = image.cloudinary_secure_url || image.secureUrl || image.image_url || image.url;
  return removeEmpty({
    "@context": "https://schema.org",
    "@type": "ImageObject",
    contentUrl,
    url: contentUrl,
    thumbnailUrl: image.thumbnail_url,
    name: image.title || image.headline || image.altText || image.alt_text || image.alt,
    headline: image.headline,
    description: image.description || image.caption || image.altText || image.alt_text || image.alt,
    caption: image.caption,
    creditText: image.creator || image.author || image.credit,
    creator: (image.creator || image.author) && { "@type": "Person", name: image.creator || image.author },
    copyrightHolder: (image.copyrightOwner || image.copyright_owner) && {
      "@type": "Organization",
      name: image.copyrightOwner || image.copyright_owner
    },
    license: image.license_url || image.license,
    acquireLicensePage: image.copyright_url,
    width: image.width,
    height: image.height,
    encodingFormat: image.mime_type,
    keywords: [...(image.keywords || []), ...(image.tags || [])].join(", "),
    contentLocation: (image.city || image.country) && {
      "@type": "Place",
      name: [image.locality, image.city, image.country].filter(Boolean).join(", "),
      geo:
        image.latitude != null && image.longitude != null
          ? { "@type": "GeoCoordinates", latitude: image.latitude, longitude: image.longitude }
          : undefined
    }
  });
}

export function buildCollectionPageSchema({ name, url, description, items = [] } = {}) {
  return removeEmpty({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    url,
    description,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: canonicalUrl(item, item.kind),
        name: item.title
      }))
    }
  });
}

export function buildPageSchema({ name, url, description, type = "WebPage" } = {}) {
  return removeEmpty({
    "@context": "https://schema.org",
    "@type": type,
    name,
    url,
    description,
    isPartOf: { "@type": "WebSite", name: site.name, url: site.url }
  });
}

export function buildImageSchemasForContent(content = {}) {
  return contentImages(content).map((image) =>
    buildImageObjectSchema({
      title: content.title,
      ...image,
      image_url: image.cloudinary_secure_url || image.secureUrl || image.image_url || image.url || imageUrl(content)
    })
  );
}

export function buildBreadcrumbSchema(items = []) {
  return removeEmpty({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url
    }))
  });
}

export function graph(...items) {
  const clean = items.filter(Boolean);
  return clean.length === 1 ? clean[0] : { "@context": "https://schema.org", "@graph": clean };
}
