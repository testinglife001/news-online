const mongoose = require("mongoose");

const { Schema } = mongoose;

const linkSchema = new Schema(
  {
    label: { type: String, trim: true },
    url: { type: String, trim: true },
    rel: { type: String, trim: true },
  },
  { _id: false }
);

const entitySchema = new Schema(
  {
    name: { type: String, trim: true },
    type: { type: String, trim: true },
    same_as: [{ type: String, trim: true }],
    description: { type: String, trim: true },
  },
  { _id: false }
);

const faqSchema = new Schema(
  {
    question: { type: String, trim: true },
    answer: { type: String, trim: true },
  },
  { _id: false }
);

const relationshipSchema = new Schema(
  {
    subject: { type: String, trim: true },
    predicate: { type: String, trim: true },
    object: { type: String, trim: true },
  },
  { _id: false }
);

const seoContentFieldNames = [
  "seoTitle",
  "metaDescription",
  "metaKeywords",
  "focusKeyword",
  "semanticKeywords",
  "entityKeywords",
  "searchIntent",
  "targetAudience",
  "canonicalUrl",
  "ogTitle",
  "ogDescription",
  "ogImage",
  "ogImageAlt",
  "twitterTitle",
  "twitterDescription",
  "twitterImageAlt",
  "isIndexed",
  "allowIndexing",
  "includeInSitemap",
  "schemaType",
  "schemaJson",
  "relatedContent",
  "internalLinks",
  "externalLinks",
  "excerpt",
  "content",
  "content_html",
  "plain_text",
  "author_bio",
  "source",
  "publisher",
  "copyrightOwner",
  "copyrightUrl",
  "licenseName",
  "licenseUrl",
  "rightsUsageTerms",
  "imageTitle",
  "imageCaption",
  "imageCredit",
  "imageDescription",
  "imageAlt",
  "socialAltText",
  "image_credit",
  "noindex",
  "locationLabel",
  "featured",
  "page_title",
  "seo_slug",
  "short_summary",
  "reading_time",
  "publish_date",
  "published_at",
  "sub_category",
  "seo_title",
  "meta_title",
  "meta_description",
  "meta_keywords",
  "focus_keyword",
  "secondary_keywords",
  "lsi_keywords",
  "semantic_keywords",
  "entity_keywords",
  "search_intent",
  "canonical_url",
  "robots_index",
  "robots_follow",
  "robots_archive",
  "robots_snippet",
  "robots_imageindex",
  "robots_noindex",
  "robots_nofollow",
  "og_title",
  "og_description",
  "og_image",
  "og_type",
  "og_url",
  "og_site_name",
  "og_locale",
  "og_image_alt",
  "twitter_title",
  "twitter_description",
  "twitter_image",
  "twitter_card_type",
  "twitter_site",
  "twitter_creator",
  "language",
  "country",
  "region",
  "city",
  "latitude",
  "longitude",
  "timezone",
  "sitemap_include",
  "news_sitemap_include",
  "image_sitemap_include",
  "priority",
  "change_frequency",
  "indexnow_submit",
  "schema_type",
  "schema_json",
  "related_articles",
  "related_reports",
  "related_news",
  "related_searches",
  "internal_links",
  "external_links",
  "faq_content",
  "knowledge_graph_entities",
  "topic_entities",
  "people_also_ask",
  "entity_relationships",
];

const normalizedSeoFieldMap = {
  page_title: "seoTitle",
  seo_slug: "slug",
  short_summary: "summary",
  publish_date: "published_at",
  seo_title: "seoTitle",
  meta_title: "seoTitle",
  meta_description: "metaDescription",
  meta_keywords: "metaKeywords",
  focus_keyword: "focusKeyword",
  secondary_keywords: "secondaryKeywords",
  lsi_keywords: "lsiKeywords",
  semantic_keywords: "semanticKeywords",
  entity_keywords: "entityKeywords",
  search_intent: "searchIntent",
  canonical_url: "canonicalUrl",
  og_title: "ogTitle",
  og_description: "ogDescription",
  og_image: "ogImage",
  og_image_alt: "ogImageAlt",
  twitter_title: "twitterTitle",
  twitter_description: "twitterDescription",
  twitter_image_alt: "twitterImageAlt",
  sitemap_include: "includeInSitemap",
  robots_index: "allowIndexing",
  schema_type: "schemaType",
  schema_json: "schemaJson",
  internal_links: "internalLinks",
  external_links: "externalLinks",
  copyright_owner: "copyrightOwner",
  copyright_url: "copyrightUrl",
  license_name: "licenseName",
  license_url: "licenseUrl",
  rights_usage_terms: "rightsUsageTerms",
  image_title: "imageTitle",
  image_caption: "imageCaption",
  image_credit: "imageCredit",
  image_description: "imageDescription",
  image_alt: "imageAlt",
  social_alt_text: "socialAltText",
  location_label: "locationLabel",
};

const reverseSeoFieldMap = Object.entries(normalizedSeoFieldMap).reduce((acc, [legacy, normalized]) => {
  if (!acc[normalized]) acc[normalized] = legacy;
  return acc;
}, {});

const seoContentFields = {
  seoTitle: { type: String, trim: true, maxlength: 70, index: true },
  metaDescription: { type: String, trim: true, maxlength: 170 },
  metaKeywords: [{ type: String, trim: true, lowercase: true }],
  focusKeyword: { type: String, trim: true, lowercase: true },
  secondaryKeywords: [{ type: String, trim: true, lowercase: true }],
  lsiKeywords: [{ type: String, trim: true, lowercase: true }],
  semanticKeywords: [{ type: String, trim: true, lowercase: true }],
  entityKeywords: [{ type: String, trim: true }],
  searchIntent: {
    type: String,
    enum: ["informational", "navigational", "commercial", "transactional", "local", "news"],
    default: "informational",
  },
  targetAudience: { type: String, trim: true },
  canonicalUrl: {
    type: String,
    trim: true,
    validate: {
      validator: (value) => !value || /^https:\/\/[^ ]+\.[^ ]+/.test(value),
      message: "canonicalUrl must be an absolute HTTPS URL",
    },
  },

  ogTitle: { type: String, trim: true, maxlength: 95 },
  ogDescription: { type: String, trim: true, maxlength: 220 },
  ogImage: { type: String, trim: true },
  ogImageAlt: { type: String, trim: true, maxlength: 140 },
  twitterTitle: { type: String, trim: true, maxlength: 70 },
  twitterDescription: { type: String, trim: true, maxlength: 200 },
  twitterImageAlt: { type: String, trim: true, maxlength: 140 },

  isIndexed: { type: Boolean, default: false, index: true },
  allowIndexing: { type: Boolean, default: true, index: true },
  noindex: { type: Boolean, default: false },
  includeInSitemap: { type: Boolean, default: true, index: true },

  schemaType: { type: String, trim: true, default: "Article" },
  schemaJson: { type: Schema.Types.Mixed },
  relatedContent: [{ type: Schema.Types.ObjectId, ref: "Content" }],
  internalLinks: [linkSchema],
  externalLinks: [linkSchema],

  page_title: { type: String, trim: true, maxlength: 70 },
  seo_slug: { type: String, trim: true, lowercase: true, index: true },
  short_summary: { type: String, trim: true, maxlength: 300 },
  excerpt: { type: String, trim: true, maxlength: 320 },
  content: { type: String },
  content_html: { type: String },
  plain_text: { type: String, index: "text" },
  reading_time: { type: Number, min: 0, default: 0 },
  author_bio: { type: String, trim: true },
  source: { type: String, trim: true },
  publisher: { type: String, trim: true },
  copyrightOwner: { type: String, trim: true },
  copyrightUrl: { type: String, trim: true },
  licenseName: { type: String, trim: true },
  licenseUrl: { type: String, trim: true },
  rightsUsageTerms: { type: String, trim: true },
  imageTitle: { type: String, trim: true },
  imageCaption: { type: String, trim: true },
  imageCredit: { type: String, trim: true },
  imageDescription: { type: String, trim: true },
  imageAlt: { type: String, trim: true },
  socialAltText: { type: String, trim: true },
  locationLabel: { type: String, trim: true },
  featured: { type: Boolean, default: false, index: true },
  publish_date: { type: Date, index: true },
  published_at: { type: Date, index: true },
  category: { type: String, trim: true, index: true },
  sub_category: { type: String, trim: true, index: true },
  tags: [{ type: String, trim: true, lowercase: true }],
  keywords: [{ type: String, trim: true, lowercase: true }],

  seo_title: { type: String, trim: true, maxlength: 70 },
  meta_title: { type: String, trim: true, maxlength: 70 },
  meta_description: { type: String, trim: true, maxlength: 170 },
  meta_keywords: [{ type: String, trim: true, lowercase: true }],
  focus_keyword: { type: String, trim: true, lowercase: true },
  secondary_keywords: [{ type: String, trim: true, lowercase: true }],
  lsi_keywords: [{ type: String, trim: true, lowercase: true }],
  semantic_keywords: [{ type: String, trim: true, lowercase: true }],
  entity_keywords: [{ type: String, trim: true }],
  search_intent: {
    type: String,
    enum: ["informational", "navigational", "commercial", "transactional", "local", "news"],
    default: "informational",
  },
  canonical_url: {
    type: String,
    trim: true,
    validate: {
      validator: (value) => !value || /^https:\/\/[^ ]+\.[^ ]+/.test(value),
      message: "canonical_url must be an absolute HTTPS URL",
    },
  },

  robots_index: { type: Boolean, default: true },
  robots_follow: { type: Boolean, default: true },
  robots_archive: { type: Boolean, default: true },
  robots_snippet: { type: Boolean, default: true },
  robots_imageindex: { type: Boolean, default: true },
  robots_noindex: { type: Boolean, default: false },
  robots_nofollow: { type: Boolean, default: false },

  og_title: { type: String, trim: true, maxlength: 95 },
  og_description: { type: String, trim: true, maxlength: 220 },
  og_image: { type: String, trim: true },
  og_type: { type: String, trim: true, default: "article" },
  og_url: { type: String, trim: true },
  og_site_name: { type: String, trim: true },
  og_locale: { type: String, trim: true, default: "en_US" },
  og_image_alt: { type: String, trim: true, maxlength: 140 },

  twitter_title: { type: String, trim: true, maxlength: 70 },
  twitter_description: { type: String, trim: true, maxlength: 200 },
  twitter_image: { type: String, trim: true },
  twitter_card_type: { type: String, trim: true, default: "summary_large_image" },
  twitter_site: { type: String, trim: true },
  twitter_creator: { type: String, trim: true },

  language: { type: String, trim: true, default: "en" },
  country: { type: String, trim: true },
  region: { type: String, trim: true },
  city: { type: String, trim: true },
  latitude: { type: Number, min: -90, max: 90 },
  longitude: { type: Number, min: -180, max: 180 },
  timezone: { type: String, trim: true },

  sitemap_include: { type: Boolean, default: true },
  news_sitemap_include: { type: Boolean, default: false },
  image_sitemap_include: { type: Boolean, default: true },
  priority: { type: Number, min: 0, max: 1, default: 0.7 },
  change_frequency: {
    type: String,
    enum: ["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"],
    default: "daily",
  },
  indexnow_submit: { type: Boolean, default: true },

  schema_type: { type: String, trim: true, default: "Article" },
  schema_json: { type: Schema.Types.Mixed },

  related_articles: [{ type: Schema.Types.ObjectId, ref: "Content" }],
  related_reports: [{ type: Schema.Types.ObjectId, ref: "Content" }],
  related_news: [{ type: Schema.Types.ObjectId, ref: "Content" }],
  related_searches: [{ type: String, trim: true }],
  internal_links: [linkSchema],
  external_links: [linkSchema],

  faq_content: [faqSchema],
  knowledge_graph_entities: [entitySchema],
  topic_entities: [entitySchema],
  people_also_ask: [faqSchema],
  entity_relationships: [relationshipSchema],
};

function firstDefined(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function syncPair(doc, normalized, legacy) {
  const value = firstDefined(doc[normalized], doc[legacy]);
  if (value !== undefined) {
    doc[normalized] = value;
    doc[legacy] = value;
  }
}

function syncSeoContentAliases(doc) {
  Object.entries(reverseSeoFieldMap).forEach(([normalized, legacy]) => syncPair(doc, normalized, legacy));

  if (!doc.seoTitle) doc.seoTitle = firstDefined(doc.meta_title, doc.seo?.metaTitle, doc.title);
  if (!doc.page_title) doc.page_title = doc.seoTitle;
  if (!doc.seo_slug && doc.slug) doc.seo_slug = doc.slug;
  if (!doc.short_summary) doc.short_summary = firstDefined(doc.summary, doc.excerpt, doc.metaDescription);
  if (!doc.publish_date) doc.publish_date = firstDefined(doc.published_at, doc.publishedAt, doc.publishDate);
  if (!doc.metaDescription) doc.metaDescription = firstDefined(doc.meta_description, doc.seo?.metaDescription, doc.summary, doc.excerpt);
  if (!doc.focusKeyword) doc.focusKeyword = firstDefined(doc.focus_keyword, doc.seo?.focusKeyword);
  if (!doc.canonicalUrl) doc.canonicalUrl = firstDefined(doc.canonical_url, doc.seo?.canonicalUrl);
  if (!doc.schemaType) doc.schemaType = firstDefined(doc.schema_type, doc.seo?.schemaType, "Article");
  if (!doc.ogImage) doc.ogImage = firstDefined(doc.og_image, doc.seo?.ogImage, doc.heroImage?.url, doc.heroImage?.image_url);
  if (!doc.ogTitle) doc.ogTitle = firstDefined(doc.og_title, doc.seoTitle, doc.title);
  if (!doc.twitterTitle) doc.twitterTitle = firstDefined(doc.twitter_title, doc.seoTitle, doc.title);
  if (!doc.ogDescription) doc.ogDescription = firstDefined(doc.og_description, doc.metaDescription, doc.summary);
  if (!doc.twitterDescription) doc.twitterDescription = firstDefined(doc.twitter_description, doc.metaDescription, doc.summary);
  if (!doc.ogImageAlt) doc.ogImageAlt = firstDefined(doc.og_image_alt, doc.imageAlt, doc.socialAltText, doc.title);
  if (!doc.twitterImageAlt) doc.twitterImageAlt = firstDefined(doc.twitter_image_alt, doc.imageAlt, doc.socialAltText, doc.title);

  doc.seo_title = doc.seoTitle;
  doc.meta_title = doc.seoTitle;
  doc.meta_description = doc.metaDescription;
  doc.focus_keyword = doc.focusKeyword;
  doc.canonical_url = doc.canonicalUrl;
  doc.schema_type = doc.schemaType;
  doc.schema_json = doc.schemaJson || doc.schema_json;
  doc.og_title = doc.ogTitle;
  doc.og_description = doc.ogDescription;
  doc.og_image = doc.ogImage;
  doc.og_image_alt = doc.ogImageAlt;
  doc.twitter_title = doc.twitterTitle;
  doc.twitter_description = doc.twitterDescription;
  doc.twitter_image_alt = doc.twitterImageAlt;
  doc.sitemap_include = doc.includeInSitemap;
  doc.robots_index = doc.allowIndexing;
  doc.robots_noindex = !doc.allowIndexing;
  doc.robots_nofollow = !doc.robots_follow;
  doc.isIndexed = doc.isIndexed || doc.status === "published";

  if (doc.noindex !== undefined) doc.allowIndexing = !doc.noindex;
  doc.image_credit = doc.imageCredit;

  if ((!doc.metaKeywords || doc.metaKeywords.length === 0) && (doc.meta_keywords?.length || doc.seo?.keywords || doc.seo?.targetKeywords)) {
    doc.metaKeywords = [...(doc.meta_keywords || []), ...(doc.seo?.keywords || []), ...(doc.seo?.targetKeywords || [])];
  }
  if (doc.metaKeywords?.length) doc.meta_keywords = doc.metaKeywords;
  if (doc.secondaryKeywords?.length) doc.secondary_keywords = doc.secondaryKeywords;
  if (doc.lsiKeywords?.length) doc.lsi_keywords = doc.lsiKeywords;
  if (doc.lsi_keywords?.length && (!doc.semanticKeywords || doc.semanticKeywords.length === 0)) doc.semanticKeywords = doc.lsi_keywords;
  if (doc.semanticKeywords?.length) doc.semantic_keywords = doc.semanticKeywords;
  if (doc.entityKeywords?.length) doc.entity_keywords = doc.entityKeywords;
  if (doc.internalLinks?.length) doc.internal_links = doc.internalLinks;
  if (doc.externalLinks?.length) doc.external_links = doc.externalLinks;
  if (!doc.imageAlt) doc.imageAlt = firstDefined(doc.altText, doc.ogImageAlt, doc.twitterImageAlt, doc.summary, doc.title);
  if (!doc.imageTitle) doc.imageTitle = firstDefined(doc.seoTitle, doc.title);
  if (!doc.imageCaption) doc.imageCaption = firstDefined(doc.metaDescription, doc.summary, doc.excerpt);
  if (!doc.imageDescription) doc.imageDescription = firstDefined(doc.metaDescription, doc.summary, doc.excerpt);
  if (!doc.socialAltText) doc.socialAltText = firstDefined(doc.imageAlt, doc.imageCaption, doc.imageTitle);
  if (!doc.locationLabel) doc.locationLabel = [doc.city, doc.region, doc.country].filter(Boolean).join(", ");
}

function buildSeoContentGroups(doc = {}) {
  return {
    coreContent: {
      title: doc.title,
      pageTitle: doc.page_title || doc.seoTitle,
      slug: doc.slug,
      seoSlug: doc.seo_slug || doc.slug,
      content: doc.content || doc.body || doc.richText,
      shortSummary: doc.short_summary || doc.summary,
      excerpt: doc.excerpt || doc.summary,
      author: doc.author,
      publisher: doc.publisher,
      status: doc.status,
      publishedAt: doc.publishedAt || doc.published_at || doc.publish_date || doc.publishDate,
    },
    seo: {
      seoTitle: doc.seoTitle || doc.seo_title || doc.meta_title || doc.seo?.metaTitle,
      metaDescription: doc.metaDescription || doc.meta_description || doc.seo?.metaDescription,
      metaKeywords: doc.metaKeywords || doc.meta_keywords || doc.seo?.keywords,
      focusKeyword: doc.focusKeyword || doc.focus_keyword || doc.seo?.focusKeyword,
      secondaryKeywords: doc.secondaryKeywords || doc.secondary_keywords,
      semanticKeywords: doc.semanticKeywords || doc.semantic_keywords,
      lsiKeywords: doc.lsiKeywords || doc.lsi_keywords,
      entityKeywords: doc.entityKeywords || doc.entity_keywords,
      searchIntent: doc.searchIntent || doc.search_intent,
      targetAudience: doc.targetAudience || doc.target_audience,
      canonicalUrl: doc.canonicalUrl || doc.canonical_url || doc.seo?.canonicalUrl,
    },
    social: {
      ogTitle: doc.ogTitle || doc.og_title,
      ogDescription: doc.ogDescription || doc.og_description,
      ogImage: doc.ogImage || doc.og_image || doc.seo?.ogImage,
      twitterTitle: doc.twitterTitle || doc.twitter_title,
      twitterDescription: doc.twitterDescription || doc.twitter_description,
    },
    discovery: {
      language: doc.language,
      country: doc.country,
      city: doc.city,
      latitude: doc.latitude,
      longitude: doc.longitude,
    },
    indexing: {
      isIndexed: doc.isIndexed,
      allowIndexing: doc.allowIndexing ?? doc.robots_index,
      includeInSitemap: doc.includeInSitemap ?? doc.sitemap_include,
    },
    schema: {
      schemaType: doc.schemaType || doc.schema_type,
      schemaJson: doc.schemaJson || doc.schema_json,
    },
    linking: {
      relatedContent: doc.relatedContent || [],
      relatedSearches: doc.related_searches || [],
      internalLinks: doc.internalLinks || doc.internal_links || [],
      externalLinks: doc.externalLinks || doc.external_links || [],
    },
    media: {
      heroImage: doc.heroImage,
      inlineImages: doc.inlineImages || [],
      multiImages: doc.multiImages || [],
    },
  };
}

function applySeoContentVirtuals(schema) {
  if (schema.virtualpath("normalizedSeo")) return;

  schema.virtual("normalizedSeo").get(function getNormalizedSeo() {
    return buildSeoContentGroups(this);
  });

  ["coreContent", "seoGroup", "social", "discovery", "indexing", "schemaGroup", "linking", "media"].forEach((name) => {
    schema.virtual(name).get(function getGroup() {
      const groups = buildSeoContentGroups(this);
      if (name === "seoGroup") return groups.seo;
      if (name === "schemaGroup") return groups.schema;
      return groups[name];
    });
  });
}

function applySeoContentDefaults(doc, kind = "Article") {
  syncSeoContentAliases(doc);
  if (!doc.content && doc.body) doc.content = doc.body;
  if (!doc.content_html && (doc.richText || doc.body)) doc.content_html = doc.richText || doc.body;
  if (!doc.plain_text && (doc.content_html || doc.content || doc.summary)) {
    doc.plain_text = String(doc.content_html || doc.content || doc.summary).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }
  if (!doc.excerpt && doc.summary) doc.excerpt = String(doc.summary).slice(0, 320);
  if (!doc.short_summary && doc.summary) doc.short_summary = String(doc.summary).slice(0, 300);
  if (!doc.published_at && (doc.publishedAt || doc.publishDate)) doc.published_at = doc.publishedAt || doc.publishDate;
  if (!doc.publish_date && doc.published_at) doc.publish_date = doc.published_at;
  if (!doc.seoTitle) doc.seoTitle = doc.meta_title || doc.seo?.metaTitle || doc.title;
  if (!doc.metaDescription) doc.metaDescription = doc.seo?.metaDescription || doc.summary || doc.excerpt;
  if (!doc.focusKeyword) doc.focusKeyword = doc.seo?.focusKeyword;
  if ((!doc.meta_keywords || doc.meta_keywords.length === 0) && (doc.seo?.keywords || doc.seo?.targetKeywords)) {
    doc.meta_keywords = [...(doc.seo.keywords || []), ...(doc.seo.targetKeywords || [])];
  }
  doc.schemaType = doc.schemaType || kind;
  syncSeoContentAliases(doc);
}

module.exports = {
  applySeoContentVirtuals,
  buildSeoContentGroups,
  normalizedSeoFieldMap,
  reverseSeoFieldMap,
  seoContentFields,
  seoContentFieldNames,
  applySeoContentDefaults,
  syncSeoContentAliases,
};
