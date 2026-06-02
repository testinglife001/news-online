// 📁 models/News.js (Single News Detail Model)
const mongoose = require("mongoose");
const { seoContentFields, applySeoContentDefaults, applySeoContentVirtuals } = require("./seoContentFields");
const { EmbeddedImageSchema } = require("./image.model");

const AuthorSchema = new mongoose.Schema({
  name: String,
  role: String,          // e.g. "Royal correspondent"
  bio: String,
  avatar: String
});

const LiveUpdateSchema = new mongoose.Schema({
  time: String,          // "5 hrs ago"
  content: String
});

const RelatedLinkSchema = new mongoose.Schema({
  title: String,
  slug: String
});

const NewsSchema = new mongoose.Schema(
  {
    /* ======================
       CORE CONTENT
    ====================== */
    title: { type: String, required: true },
    subtitle: String,
    slug: { type: String, unique: true },
    summary: String,

    body: {               // rich HTML or blocks
      type: String,
      required: true
    },

    /* ======================
       MEDIA
    ====================== */
    heroImage: EmbeddedImageSchema,
    inlineImages: [EmbeddedImageSchema],

    videoUrl: String,
    audioUrl: String,

    /* ======================
       AUTHOR & META
    ====================== */
    author: AuthorSchema,

    publishedAt: Date,
    publishDate: Date,
    updatedAt: Date,

    location: String,     // "UK", "US & Canada"
    readingTime: Number,  // minutes

    /* ======================
       STATUS FLAGS
    ====================== */
    isLive: { type: Boolean, default: false },
    liveUpdates: [LiveUpdateSchema],

    status: {
      type: String,
      enum: ["draft", "approved", "published", "drop", "editing"],
      default: "draft"
    },

    /* ======================
       CATEGORIZATION
    ====================== */
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category"
    },
    subCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubCategory"
    },

    tags: [String],
    topics: [String],     // "UK Royal Family", "Andrew Mountbatten-Windsor"

    /* ======================
       RELATED CONTENT
    ====================== */
    relatedStories: [RelatedLinkSchema],
    moreFromBBC: [RelatedLinkSchema],

    /* ======================
       PROMOS
    ====================== */
    newsletter: {
      title: String,
      description: String,
      signupUrl: String
    },

    /* ======================
       ENGAGEMENT
    ====================== */
    views: { type: Number, default: 0 },
    savedCount: { type: Number, default: 0 },

    /* ======================
       SEO
    ====================== */
    seo: {
      metaTitle: String,
      metaDescription: String,
      focusKeyword: String,
      keywords: [String],
      targetKeywords: [String],
      canonicalUrl: String,
      robots: String,
      authorName: String,
      authorProfileId: String,
      publisherName: String,
      publisherProfileId: String,
      publisherLogo: String,
      schemaType: String,
      articleSection: String,
      ogImage: String
    }
  },
  { timestamps: true }
);

NewsSchema.add(seoContentFields);
applySeoContentVirtuals(NewsSchema);

NewsSchema.pre("validate", function syncNewsSeoFields(next) {
  applySeoContentDefaults(this, "NewsArticle");
  if (!this.author_bio && this.author?.bio) this.author_bio = this.author.bio;
  next();
});

NewsSchema.index(
  {
    title: "text",
    subtitle: "text",
    summary: "text",
    body: "text",
    tags: "text",
  },
  {
    name: "news_fulltext",
    weights: { title: 10, subtitle: 5, summary: 3, body: 1, tags: 8 },
  }
);

module.exports = mongoose.model("News", NewsSchema);
