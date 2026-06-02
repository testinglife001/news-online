const mongoose = require("mongoose");

const { Schema } = mongoose;

const linkSchema = new Schema(
  {
    label: { type: String, trim: true },
    url: { type: String, trim: true },
    rel: { type: String, trim: true },
  },
  { _id: false },
);

const entityRelationshipSchema = new Schema(
  {
    source: { type: String, trim: true },
    relation: { type: String, trim: true },
    target: { type: String, trim: true },
  },
  { _id: false },
);

const geoPointSchema = new Schema(
  {
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
  },
  { _id: false },
);

const SEOContentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 220 },
    slug: { type: String, required: true, trim: true, lowercase: true, index: true },
    summary: { type: String, trim: true, maxlength: 600 },
    excerpt: { type: String, trim: true, maxlength: 600 },
    content: { type: String, default: "" },
    content_html: { type: String, default: "" },
    plain_text: { type: String, default: "" },
    author: { type: String, trim: true, index: true },
    author_bio: { type: String, trim: true },
    source: { type: String, trim: true },
    publisher: { type: String, trim: true },
    status: {
      type: String,
      enum: ["draft", "review", "scheduled", "published", "archived"],
      default: "draft",
      index: true,
    },
    featured: { type: Boolean, default: false, index: true },
    published_at: { type: Date, index: true },

    seo_title: { type: String, trim: true, maxlength: 70 },
    meta_title: { type: String, trim: true, maxlength: 70 },
    meta_description: { type: String, trim: true, maxlength: 180 },
    meta_keywords: [{ type: String, trim: true }],
    focus_keyword: { type: String, trim: true, index: true },
    secondary_keywords: [{ type: String, trim: true }],
    semantic_keywords: [{ type: String, trim: true }],
    entity_keywords: [{ type: String, trim: true }],
    search_intent: {
      type: String,
      enum: ["informational", "navigational", "commercial", "transactional", "local", "news", "research"],
      default: "informational",
    },
    canonical_url: { type: String, trim: true },

    robots_index: { type: Boolean, default: true },
    robots_follow: { type: Boolean, default: true },
    robots_archive: { type: Boolean, default: true },
    robots_snippet: { type: Boolean, default: true },
    robots_imageindex: { type: Boolean, default: true },
    robots_noindex: { type: Boolean, default: false, index: true },
    robots_nofollow: { type: Boolean, default: false },

    og_title: { type: String, trim: true },
    og_description: { type: String, trim: true },
    og_image: { type: String, trim: true },
    og_type: { type: String, trim: true, default: "article" },
    og_url: { type: String, trim: true },
    og_site_name: { type: String, trim: true },
    og_locale: { type: String, trim: true, default: "en_US" },
    og_image_alt: { type: String, trim: true },

    twitter_title: { type: String, trim: true },
    twitter_description: { type: String, trim: true },
    twitter_image: { type: String, trim: true },
    twitter_card_type: { type: String, trim: true, default: "summary_large_image" },
    twitter_site: { type: String, trim: true },
    twitter_creator: { type: String, trim: true },

    language: { type: String, trim: true, default: "en", index: true },
    country: { type: String, trim: true, index: true },
    region: { type: String, trim: true },
    city: { type: String, trim: true, index: true },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    timezone: { type: String, trim: true },
    geo: geoPointSchema,

    sitemap_include: { type: Boolean, default: true, index: true },
    news_sitemap_include: { type: Boolean, default: false, index: true },
    image_sitemap_include: { type: Boolean, default: true, index: true },
    priority: { type: Number, min: 0, max: 1, default: 0.7 },
    change_frequency: {
      type: String,
      enum: ["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"],
      default: "daily",
    },
    indexnow_submit: { type: Boolean, default: true },

    schema_type: { type: String, trim: true, default: "Article" },
    schema_json: { type: Schema.Types.Mixed },

    related_articles: [{ type: Schema.Types.ObjectId, ref: "Article" }],
    related_reports: [{ type: Schema.Types.ObjectId, ref: "Report" }],
    related_news: [{ type: Schema.Types.ObjectId, ref: "News" }],
    internal_links: [linkSchema],
    external_links: [linkSchema],

    faq_content: [
      {
        question: { type: String, trim: true },
        answer: { type: String, trim: true },
      },
    ],
    knowledge_graph_entities: [{ type: String, trim: true }],
    topic_entities: [{ type: String, trim: true }],
    people_also_ask: [{ type: String, trim: true }],
    entity_relationships: [entityRelationshipSchema],
  },
  {
    timestamps: true,
    strict: true,
  },
);

SEOContentSchema.index({ slug: 1, language: 1 }, { unique: true });
SEOContentSchema.index({ title: "text", summary: "text", plain_text: "text", meta_keywords: "text" });
SEOContentSchema.index({ published_at: -1, status: 1 });

SEOContentSchema.pre("validate", function normalizeSeoContent(next) {
  if (!this.slug && this.title) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  if (!this.plain_text) {
    this.plain_text = String(this.content || this.content_html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }

  if (this.robots_noindex) this.robots_index = false;
  if (this.robots_nofollow) this.robots_follow = false;
  if (this.latitude != null || this.longitude != null) {
    this.geo = { latitude: this.latitude, longitude: this.longitude };
  }

  next();
});

SEOContentSchema.methods.buildRobotsDirective = function buildRobotsDirective() {
  const directives = [
    this.robots_noindex || !this.robots_index ? "noindex" : "index",
    this.robots_nofollow || !this.robots_follow ? "nofollow" : "follow",
  ];

  if (!this.robots_archive) directives.push("noarchive");
  if (!this.robots_snippet) directives.push("nosnippet");
  if (!this.robots_imageindex) directives.push("noimageindex");

  return directives.join(", ");
};

module.exports = SEOContentSchema;
