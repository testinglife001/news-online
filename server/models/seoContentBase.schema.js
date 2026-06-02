const mongoose = require("mongoose");
const slugify = require("slugify");
const readingTime = require("reading-time");
const { htmlToText } = require("html-to-text");
const {
  applySeoContentDefaults,
  applySeoContentVirtuals,
  seoContentFields,
  syncSeoContentAliases,
} = require("./seoContentFields");

const { Schema } = mongoose;

const SEOContentBaseSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, trim: true, index: true },
    content: { type: String },
    excerpt: { type: String, trim: true },
    author: Schema.Types.Mixed,
    publisher: { type: String, trim: true },
    status: { type: String, default: "draft", index: true },
    publishedAt: { type: Date, index: true },
    ...seoContentFields,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

applySeoContentVirtuals(SEOContentBaseSchema);

SEOContentBaseSchema.pre("validate", function normalizeBaseSeo(next) {
  if (!this.slug && this.title) {
    this.slug = slugify(this.title, { lower: true, strict: true, trim: true });
  }
  if (!this.seo_slug && this.slug) this.seo_slug = this.slug;
  if (!this.page_title) this.page_title = this.seoTitle || this.seo_title || this.title;
  if (!this.plain_text && (this.content_html || this.content || this.excerpt)) {
    this.plain_text = htmlToText(String(this.content_html || this.content || this.excerpt), {
      wordwrap: false,
      selectors: [{ selector: "a", options: { ignoreHref: true } }],
    }).replace(/\s+/g, " ").trim();
  }
  if (!this.reading_time && this.plain_text) this.reading_time = Math.ceil(readingTime(this.plain_text).minutes);
  applySeoContentDefaults(this, this.schemaType || "Article");
  syncSeoContentAliases(this);
  next();
});

module.exports = {
  SEOContentBaseSchema,
};
