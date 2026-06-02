import { Helmet } from "react-helmet-async";

export function buildMetadata(doc = {}) {
  const seo = doc.seo || {};
  const title = doc.seo_title || doc.seoTitle || doc.metaTitle || doc.meta_title || seo.metaTitle || seo.title || doc.title;
  const description = doc.meta_description || doc.metaDescription || seo.metaDescription || doc.summary || doc.excerpt;
  const canonical = doc.canonical_url || doc.canonicalUrl || seo.canonicalUrl || doc.url;
  const keywords = [
    ...(doc.meta_keywords || doc.metaKeywords || []),
    ...(seo.keywords || []),
    ...(seo.targetKeywords || []),
    ...(doc.tags || []),
  ]
    .map((item) => (typeof item === "object" ? item.name || item.slug : item))
    .filter(Boolean)
    .join(", ");
  const robots = seo.robots || [
    doc.robotsNoindex === true || doc.robots_index === false || doc.robotsIndex === false || doc.allowIndexing === false ? "noindex" : "index",
    doc.robotsNofollow === true || doc.robots_follow === false || doc.robotsFollow === false ? "nofollow" : "follow",
    doc.robotsArchive === false ? "noarchive" : "",
    doc.robotsSnippet === false ? "nosnippet" : "",
    doc.robotsImageindex === false ? "noimageindex" : "",
  ].join(",");
  const image = doc.og_image || doc.ogImage || seo.ogImage || doc.heroImage?.url || doc.heroImage?.image_url;

  return {
    title,
    description,
    keywords,
    robots,
    canonical,
    openGraph: {
      title: doc.og_title || doc.ogTitle || seo.ogTitle || title,
      description: doc.og_description || doc.ogDescription || seo.ogDescription || description,
      url: doc.og_url || canonical,
      type: doc.og_type || doc.ogType || "article",
      locale: doc.og_locale || doc.ogLocale || "en_US",
      siteName: doc.og_site_name || doc.ogSiteName || seo.publisherName || "News Online",
      image,
      imageAlt: doc.og_image_alt || seo.ogImageAlt || doc.heroImage?.alt || title,
      publishedTime: doc.publish_date || doc.published_at || doc.publishedAt || doc.publishDate,
      modifiedTime: doc.updated_at || doc.updatedAt,
      author: seo.authorName || doc.author?.name || doc.author,
    },
    twitter: {
      card: doc.twitter_card_type || doc.twitterCardType || "summary_large_image",
      title: doc.twitter_title || seo.twitterTitle || title,
      description: doc.twitter_description || seo.twitterDescription || description,
      image: doc.twitter_image || image,
      site: doc.twitter_site || seo.twitterSite,
      creator: doc.twitter_creator || seo.twitterCreator || seo.authorName,
    },
    geo: {
      region: doc.region || doc.country || seo.country,
      placename: doc.city || seo.city || doc.location,
    },
  };
}

export function JsonLd({ schema, id = "page-jsonld" }) {
  if (!schema) return null;
  return (
    <Helmet>
      <script id={id} type="application/ld+json">
        {JSON.stringify(schema)}
      </script>
    </Helmet>
  );
}

export default function SeoHead({ doc, schema, id = "page-jsonld" }) {
  if (!doc) return null;
  const metadata = buildMetadata(doc);
  const jsonLd = schema || doc.schema_json || doc.schemaJson;

  return (
    <Helmet>
      {metadata.title && <title>{metadata.title}</title>}
      {metadata.description && <meta name="description" content={metadata.description} />}
      {metadata.keywords && <meta name="keywords" content={metadata.keywords} />}
      {metadata.robots && <meta name="robots" content={metadata.robots.replace(/,+/g, ",").replace(/^,|,$/g, "")} />}
      {metadata.canonical && <link rel="canonical" href={metadata.canonical} />}

      {metadata.openGraph.title && <meta property="og:title" content={metadata.openGraph.title} />}
      {metadata.openGraph.description && <meta property="og:description" content={metadata.openGraph.description} />}
      {metadata.openGraph.url && <meta property="og:url" content={metadata.openGraph.url} />}
      {metadata.openGraph.type && <meta property="og:type" content={metadata.openGraph.type} />}
      {metadata.openGraph.locale && <meta property="og:locale" content={metadata.openGraph.locale} />}
      {metadata.openGraph.siteName && <meta property="og:site_name" content={metadata.openGraph.siteName} />}
      {metadata.openGraph.image && <meta property="og:image" content={metadata.openGraph.image} />}
      {metadata.openGraph.imageAlt && <meta property="og:image:alt" content={metadata.openGraph.imageAlt} />}
      {metadata.openGraph.publishedTime && <meta property="article:published_time" content={metadata.openGraph.publishedTime} />}
      {metadata.openGraph.modifiedTime && <meta property="article:modified_time" content={metadata.openGraph.modifiedTime} />}
      {metadata.openGraph.author && <meta property="article:author" content={metadata.openGraph.author} />}

      {metadata.twitter.card && <meta name="twitter:card" content={metadata.twitter.card} />}
      {metadata.twitter.title && <meta name="twitter:title" content={metadata.twitter.title} />}
      {metadata.twitter.description && <meta name="twitter:description" content={metadata.twitter.description} />}
      {metadata.twitter.image && <meta name="twitter:image" content={metadata.twitter.image} />}
      {metadata.twitter.site && <meta name="twitter:site" content={metadata.twitter.site} />}
      {metadata.twitter.creator && <meta name="twitter:creator" content={metadata.twitter.creator} />}

      {metadata.geo.region && <meta name="geo.region" content={metadata.geo.region} />}
      {metadata.geo.placename && <meta name="geo.placename" content={metadata.geo.placename} />}
      {jsonLd && <script id={id} type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </Helmet>
  );
}
