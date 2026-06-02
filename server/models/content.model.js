const mongoose = require("mongoose");
const slugify = require("slugify");
const readingTime = require("reading-time");
const { htmlToText } = require("html-to-text");
const { buildSeoContentGroups } = require("./seoContentFields");

const { Schema } = mongoose;

const LinkSchema = new Schema(
  {
    label: { type: String, trim: true },
    url: { type: String, trim: true },
    rel: { type: String, trim: true },
  },
  { _id: false }
);

const EntitySchema = new Schema(
  {
    name: { type: String, trim: true },
    type: { type: String, trim: true },
    same_as: [{ type: String, trim: true }],
    description: { type: String, trim: true },
  },
  { _id: false }
);

const FaqSchema = new Schema(
  {
    question: { type: String, trim: true },
    answer: { type: String, trim: true },
  },
  { _id: false }
);

const EntityRelationshipSchema = new Schema(
  {
    subject: { type: String, trim: true },
    predicate: { type: String, trim: true },
    object: { type: String, trim: true },
  },
  { _id: false }
);

const SEOContentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    pageTitle: { type: String, trim: true, maxlength: 70 },
    page_title: { type: String, trim: true, maxlength: 70 },
    slug: { type: String, trim: true, lowercase: true, index: true },
    seoSlug: { type: String, trim: true, lowercase: true, index: true },
    seo_slug: { type: String, trim: true, lowercase: true, index: true },
    summary: { type: String, trim: true, maxlength: 320 },
    shortSummary: { type: String, trim: true, maxlength: 300 },
    short_summary: { type: String, trim: true, maxlength: 300 },
    excerpt: { type: String, trim: true, maxlength: 500 },
    content: { type: String, default: "" },
    contentHtml: { type: String, default: "" },
    content_html: { type: String, default: "" },
    plainText: { type: String, default: "", index: "text" },
    plain_text: { type: String, default: "", index: "text" },
    readingTime: { type: Number, min: 0, default: 0 },
    reading_time: { type: Number, min: 0, default: 0 },
    author: { type: String, trim: true },
    authorBio: { type: String, trim: true },
    author_bio: { type: String, trim: true },
    source: { type: String, trim: true },
    publisher: { type: String, trim: true },
    status: {
      type: String,
      enum: ["draft", "pending", "rejected", "approved", "published", "review", "scheduled", "archived"],
      default: "draft",
      index: true,
    },
    featured: { type: Boolean, default: false, index: true },
    publish_date: { type: Date, index: true },
    publishedAt: { type: Date, index: true },
    published_at: { type: Date, index: true },
    category: { type: String, trim: true, index: true },
    subCategory: { type: String, trim: true, index: true },
    sub_category: { type: String, trim: true, index: true },
    tags: [{ type: String, trim: true, lowercase: true }],
    keywords: [{ type: String, trim: true, lowercase: true }],

    seoTitle: { type: String, trim: true, maxlength: 70, index: true },
    metaTitle: { type: String, trim: true, maxlength: 70 },
    metaDescription: { type: String, trim: true, maxlength: 180 },
    metaKeywords: [{ type: String, trim: true, lowercase: true }],
    focusKeyword: { type: String, trim: true, lowercase: true },
    secondaryKeywords: [{ type: String, trim: true, lowercase: true }],
    lsiKeywords: [{ type: String, trim: true, lowercase: true }],
    semanticKeywords: [{ type: String, trim: true, lowercase: true }],
    entityKeywords: [{ type: String, trim: true }],
    searchIntent: {
      type: String,
      enum: ["informational", "navigational", "commercial", "transactional", "local", "news", ""],
      default: "informational",
    },
    canonicalUrl: {
      type: String,
      trim: true,
      validate: {
        validator: (value) => !value || /^https:\/\/[^ ]+\.[^ ]+/.test(value),
        message: "canonicalUrl must be an absolute HTTPS URL",
      },
    },

    seo_title: { type: String, trim: true, maxlength: 70 },
    meta_title: { type: String, trim: true, maxlength: 70 },
    meta_description: { type: String, trim: true, maxlength: 180 },
    meta_keywords: [{ type: String, trim: true, lowercase: true }],
    focus_keyword: { type: String, trim: true, lowercase: true },
    secondary_keywords: [{ type: String, trim: true, lowercase: true }],
    lsi_keywords: [{ type: String, trim: true, lowercase: true }],
    semantic_keywords: [{ type: String, trim: true, lowercase: true }],
    entity_keywords: [{ type: String, trim: true }],
    search_intent: {
      type: String,
      enum: ["informational", "navigational", "commercial", "transactional", "local", "news", ""],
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

    ogTitle: { type: String, trim: true, maxlength: 95 },
    ogDescription: { type: String, trim: true, maxlength: 200 },
    ogImage: { type: String, trim: true },
    twitterTitle: { type: String, trim: true, maxlength: 70 },
    twitterDescription: { type: String, trim: true, maxlength: 200 },

    robots_index: { type: Boolean, default: true },
    robotsIndex: { type: Boolean, default: true },
    robots_follow: { type: Boolean, default: true },
    robotsFollow: { type: Boolean, default: true },
    robots_archive: { type: Boolean, default: true },
    robotsArchive: { type: Boolean, default: true },
    robots_snippet: { type: Boolean, default: true },
    robotsSnippet: { type: Boolean, default: true },
    robots_imageindex: { type: Boolean, default: true },
    robotsImageindex: { type: Boolean, default: true },
    robots_noindex: { type: Boolean, default: false },
    robotsNoindex: { type: Boolean, default: false },
    robots_nofollow: { type: Boolean, default: false },
    robotsNofollow: { type: Boolean, default: false },

    og_title: { type: String, trim: true, maxlength: 95 },
    og_description: { type: String, trim: true, maxlength: 200 },
    og_image: { type: String, trim: true },
    ogType: { type: String, trim: true, default: "article" },
    og_type: { type: String, trim: true, default: "article" },
    ogUrl: { type: String, trim: true },
    og_url: { type: String, trim: true },
    ogSiteName: { type: String, trim: true },
    og_site_name: { type: String, trim: true },
    ogLocale: { type: String, trim: true, default: "en_US" },
    og_locale: { type: String, trim: true, default: "en_US" },
    ogImageAlt: { type: String, trim: true, maxlength: 160 },
    og_image_alt: { type: String, trim: true, maxlength: 160 },

    twitter_title: { type: String, trim: true, maxlength: 70 },
    twitter_description: { type: String, trim: true, maxlength: 200 },
    twitter_image: { type: String, trim: true },
    twitterImage: { type: String, trim: true },
    twitterCardType: { type: String, trim: true, default: "summary_large_image" },
    twitter_card_type: { type: String, trim: true, default: "summary_large_image" },
    twitterSite: { type: String, trim: true },
    twitter_site: { type: String, trim: true },
    twitterCreator: { type: String, trim: true },
    twitter_creator: { type: String, trim: true },

    language: { type: String, trim: true, default: "en" },
    country: { type: String, trim: true },
    region: { type: String, trim: true },
    city: { type: String, trim: true },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    timezone: { type: String, trim: true },

    sitemap_include: { type: Boolean, default: true, index: true },
    sitemapInclude: { type: Boolean, default: true, index: true },
    news_sitemap_include: { type: Boolean, default: false, index: true },
    newsSitemapInclude: { type: Boolean, default: false, index: true },
    image_sitemap_include: { type: Boolean, default: true },
    imageSitemapInclude: { type: Boolean, default: true },
    priority: { type: Number, min: 0, max: 1, default: 0.7 },
    changeFrequency: {
      type: String,
      enum: ["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"],
      default: "daily",
    },
    change_frequency: {
      type: String,
      enum: ["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"],
      default: "daily",
    },
    lastModified: { type: Date },
    indexNowSubmit: { type: Boolean, default: true },
    indexnow_submit: { type: Boolean, default: true },

    isIndexed: { type: Boolean, default: false, index: true },
    allowIndexing: { type: Boolean, default: true, index: true },
    includeInSitemap: { type: Boolean, default: true, index: true },

    schemaType: { type: String, trim: true, default: "Article" },
    schemaJson: { type: Schema.Types.Mixed },

    schema_type: { type: String, trim: true, default: "Article" },
    schema_json: { type: Schema.Types.Mixed },

    related_articles: [{ type: Schema.Types.ObjectId, ref: "Content" }],
    relatedArticles: [{ type: Schema.Types.ObjectId, ref: "Content" }],
    related_reports: [{ type: Schema.Types.ObjectId, ref: "Report" }],
    related_news: [{ type: Schema.Types.ObjectId, ref: "News" }],
    relatedContent: [{ type: Schema.Types.ObjectId, ref: "Content" }],
    related_searches: [{ type: String, trim: true }],
    internalLinks: [LinkSchema],
    externalLinks: [LinkSchema],
    internal_links: [LinkSchema],
    external_links: [LinkSchema],

    faq_content: [FaqSchema],
    faqContent: [FaqSchema],
    knowledge_graph_entities: [EntitySchema],
    knowledgeGraphEntities: [EntitySchema],
    topic_entities: [EntitySchema],
    topicEntities: [EntitySchema],
    people_also_ask: [FaqSchema],
    peopleAlsoAsk: [{ type: String, trim: true }],
    entity_relationships: [EntityRelationshipSchema],
    entityRelationships: [Schema.Types.Mixed],

    h1: { type: String, trim: true },
    h2: [{ type: String, trim: true }],
    h3: [{ type: String, trim: true }],
    h4: [{ type: String, trim: true }],
    h5: [{ type: String, trim: true }],
    h6: [{ type: String, trim: true }],

    facebookTitle: { type: String, trim: true },
    facebookDescription: { type: String, trim: true },
    linkedinTitle: { type: String, trim: true },
    linkedinDescription: { type: String, trim: true },
    pinterestTitle: { type: String, trim: true },
    pinterestDescription: { type: String, trim: true },
  },
  {
    timestamps: true,
    discriminatorKey: "content_kind",
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

SEOContentSchema.index({ slug: 1, content_kind: 1 }, { unique: true });
SEOContentSchema.index({ title: "text", summary: "text", plain_text: "text", focus_keyword: "text" });

SEOContentSchema.virtual("normalizedSeo").get(function getNormalizedSeo() {
  return buildSeoContentGroups(this);
});

SEOContentSchema.pre("validate", function normalizeSeoContent(next) {
  if (!this.slug && this.title) {
    this.slug = slugify(this.title, { lower: true, strict: true, trim: true });
  }
  if (!this.seo_slug && this.slug) this.seo_slug = this.slug;
  if (!this.page_title) this.page_title = this.seoTitle || this.seo_title || this.title;
  if (!this.short_summary) this.short_summary = this.summary || this.excerpt;

  const pairs = [
    ["seoTitle", "seo_title"],
    ["seoTitle", "meta_title"],
    ["metaDescription", "meta_description"],
    ["metaKeywords", "meta_keywords"],
    ["focusKeyword", "focus_keyword"],
    ["secondaryKeywords", "secondary_keywords"],
    ["lsiKeywords", "lsi_keywords"],
    ["semanticKeywords", "semantic_keywords"],
    ["entityKeywords", "entity_keywords"],
    ["searchIntent", "search_intent"],
    ["canonicalUrl", "canonical_url"],
    ["ogTitle", "og_title"],
    ["ogDescription", "og_description"],
    ["ogImage", "og_image"],
    ["twitterTitle", "twitter_title"],
    ["twitterDescription", "twitter_description"],
    ["schemaType", "schema_type"],
    ["schemaJson", "schema_json"],
    ["includeInSitemap", "sitemap_include"],
    ["allowIndexing", "robots_index"],
    ["published_at", "publish_date"],
    ["internalLinks", "internal_links"],
    ["externalLinks", "external_links"],
  ];
  for (const [camel, legacy] of pairs) {
    const value = this[camel] ?? this[legacy];
    if (value !== undefined && value !== null) {
      this[camel] = value;
      this[legacy] = value;
    }
  }
  if (!this.seoTitle && this.title) this.seoTitle = this.title;
  if (!this.metaDescription && this.summary) this.metaDescription = this.summary.slice(0, 180);
  if (!this.meta_title && this.seo_title) this.meta_title = this.seo_title;
  if (!this.seo_title && this.meta_title) this.seo_title = this.meta_title;
  if (!this.meta_description && this.summary) this.meta_description = this.summary.slice(0, 180);
  if (!this.excerpt && this.summary) this.excerpt = this.summary;
  if (!this.plain_text && (this.content_html || this.content || this.summary)) {
    this.plain_text = htmlToText(String(this.content_html || this.content || this.summary), {
      wordwrap: false,
      selectors: [{ selector: "a", options: { ignoreHref: true } }],
    }).replace(/\s+/g, " ").trim();
  }
  if (!this.reading_time && this.plain_text) this.reading_time = Math.ceil(readingTime(this.plain_text).minutes);
  if (!this.published_at && this.publishedAt) this.published_at = this.publishedAt;
  if (!this.publish_date && this.published_at) this.publish_date = this.published_at;
  if (!this.published_at && this.publish_date) this.published_at = this.publish_date;
  this.seo_title = this.seoTitle || this.seo_title;
  this.meta_title = this.seoTitle || this.meta_title;
  this.meta_description = this.metaDescription || this.meta_description;
  this.focus_keyword = this.focusKeyword || this.focus_keyword;
  this.secondary_keywords = this.secondaryKeywords?.length ? this.secondaryKeywords : this.secondary_keywords;
  this.lsi_keywords = this.lsiKeywords?.length ? this.lsiKeywords : this.lsi_keywords;
  if ((!this.semanticKeywords || this.semanticKeywords.length === 0) && this.lsi_keywords?.length) this.semanticKeywords = this.lsi_keywords;
  this.canonical_url = this.canonicalUrl || this.canonical_url;
  this.schema_type = this.schemaType || this.schema_type;
  this.schema_json = this.schemaJson || this.schema_json;
  this.sitemap_include = this.includeInSitemap;
  this.robots_index = this.allowIndexing;
  if (!this.ogTitle) this.ogTitle = this.seoTitle || this.title;
  if (!this.og_title) this.og_title = this.ogTitle;
  if (!this.twitterTitle) this.twitterTitle = this.ogTitle || this.seoTitle || this.title;
  if (!this.twitter_title) this.twitter_title = this.twitterTitle;
  if (!this.ogImage && this.featured_image) this.ogImage = this.featured_image;
  if (!this.og_image && this.ogImage) this.og_image = this.ogImage;
  this.robots_noindex = !this.allowIndexing;
  this.robots_nofollow = !this.robots_follow;
  this.pageTitle = this.pageTitle || this.page_title;
  this.seoSlug = this.seoSlug || slugify(this.seoTitle || this.seo_title || this.title || this.slug, { lower: true, strict: true, trim: true });
  this.seo_slug = this.seo_slug || this.seoSlug;
  this.shortSummary = this.shortSummary || this.short_summary;
  this.contentHtml = this.contentHtml || this.content_html;
  this.plainText = this.plainText || this.plain_text;
  this.readingTime = this.readingTime || this.reading_time || (this.plainText ? Math.ceil(readingTime(this.plainText).minutes) : 0);
  this.reading_time = this.reading_time || this.readingTime;
  this.lastModified = new Date();
  this.isIndexed = this.isIndexed || this.status === "published";
  next();
});

const Content = mongoose.models.Content || mongoose.model("Content", SEOContentSchema);

module.exports = {
  Content,
  SEOContentSchema,
  LinkSchema,
  EntitySchema,
  FaqSchema,
  EntityRelationshipSchema,
};
