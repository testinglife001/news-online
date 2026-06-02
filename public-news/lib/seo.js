import { site } from "./site";

export function getTitle(item = {}) {
  return item.seo_title || item.meta_title || item.seo?.metaTitle || item.title || site.name;
}

export function getDescription(item = {}) {
  return item.meta_description || item.metaDescription || item.seo?.metaDescription || item.summary || item.excerpt || "";
}

export function getImage(item = {}) {
  return (
    item.og_image ||
    item.seo?.ogImage ||
    item.heroImage?.cloudinary_secure_url ||
    item.heroImage?.image_url ||
    item.heroImage?.url ||
    item.inlineImages?.[0]?.cloudinary_secure_url ||
    item.inlineImages?.[0]?.image_url ||
    item.inlineImages?.[0]?.url
  );
}

export function getImageAlt(item = {}) {
  return item.og_image_alt || item.seo?.ogImageAlt || item.heroImage?.alt_text || item.heroImage?.alt || item.title || "";
}

export function getCanonical(item = {}, kind = "contents") {
  if (item.canonical_url || item.canonicalUrl || item.seo?.canonicalUrl) {
    return item.canonical_url || item.canonicalUrl || item.seo?.canonicalUrl;
  }
  return item.slug ? `${site.url.replace(/\/$/, "")}/${kind}/${item.slug}` : site.url;
}

export function getKeywords(item = {}) {
  return [
    ...(item.meta_keywords || item.metaKeywords || []),
    ...(item.seo?.keywords || []),
    ...(item.seo?.targetKeywords || []),
    ...(item.tags || []).map((tag) => (typeof tag === "string" ? tag : tag.name || tag.slug)),
  ].filter(Boolean);
}

export function buildPageMetadata(item = {}, kind = "contents") {
  const title = getTitle(item);
  const description = getDescription(item);
  const image = getImage(item);
  const canonical = getCanonical(item, kind);
  const keywords = getKeywords(item);

  return {
    title,
    description,
    keywords,
    robots: {
      index: item.robots_index !== false && item.allowIndexing !== false,
      follow: item.robots_follow !== false,
    },
    alternates: { canonical },
    openGraph: {
      title: item.og_title || item.seo?.ogTitle || title,
      description: item.og_description || item.seo?.ogDescription || description,
      url: canonical,
      type: "article",
      siteName: site.name,
      locale: item.og_locale || "en_US",
      images: image ? [{ url: image, width: 1200, height: 630, alt: getImageAlt(item) }] : [],
      publishedTime: item.publish_date || item.published_at || item.publishedAt || item.publishDate,
      modifiedTime: item.updated_at || item.updatedAt,
      authors: item.author?.name ? [item.author.name] : item.author ? [String(item.author)] : [],
    },
    twitter: {
      card: item.twitter_card_type || "summary_large_image",
      title: item.twitter_title || item.seo?.twitterTitle || title,
      description: item.twitter_description || item.seo?.twitterDescription || description,
      images: item.twitter_image || image ? [item.twitter_image || image] : [],
      creator: item.twitter_creator || item.seo?.twitterCreator,
    },
    other: {
      "geo.region": item.region || item.country || item.seo?.country || "",
      "geo.placename": item.city || item.location || item.seo?.city || "",
    },
  };
}
