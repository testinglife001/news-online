const mongoose = require("mongoose");
const { seoContentFields, applySeoContentDefaults, applySeoContentVirtuals } = require("./seoContentFields");
const { EmbeddedImageSchema } = require("./image.model");
const { Schema } = mongoose;

const BlockSchema = new Schema(
  {
    id: String,
    type: String,
    content: String,
    position: Number,
    inlineImages: [EmbeddedImageSchema],
    multiImages: [EmbeddedImageSchema],
  },
  { _id: false }
);

const CommentSchema = new Schema({
  id: String,
  blockId: String,
  author: Schema.Types.Mixed,
  text: String,
  assignee: String,
  resolved: { type: Boolean, default: false },
  resolvedBy: Schema.Types.Mixed,
  resolvedAt: Date,
  createdAt: { type: Date, default: Date.now },
});

const SuggestionSchema = new Schema({
  id: String,
  blockId: String,
  author: Schema.Types.Mixed,
  originalText: String,
  suggestedText: String,
  assignee: String,
  status: {
    type: String,
    enum: ["pending", "accepted", "rejected"],
    default: "pending",
  },
  reviewedBy: Schema.Types.Mixed,
  reviewedAt: Date,
  createdAt: { type: Date, default: Date.now },
});

const PresenceSchema = new Schema({
  userId: String,
  name: String,
  color: String,
  blockId: String,
  cursorPosition: Number,
  socketId: String,
});

const LiveUpdateSchema = new Schema({
  time: String,
  content: String,
});

const RelatedLinkSchema = new Schema({
  title: String,
  slug: String,
});

const ReportSchema = new Schema(
  {
    title: { type: String, required: true },
    subtitle: String,
    slug: { type: String, unique: true },

    summary: String,
    body: String,
    richText: String,
    author: { type: Schema.Types.ObjectId, ref: "User" },

    blocks: [BlockSchema],
    heroImage: EmbeddedImageSchema,
    inlineImages: [EmbeddedImageSchema],
    multiImages: [EmbeddedImageSchema],
    hashtags: [String],

    comments: [CommentSchema],
    suggestions: [SuggestionSchema],
    presence: [PresenceSchema],

    videoUrl: String,
    audioUrl: String,

    publishedAt: Date,
    location: String,
    readingTime: Number,

    isLive: { type: Boolean, default: false },
    liveUpdates: [LiveUpdateSchema],

    isBreaking: { type: Boolean, default: false },
    isHero: { type: Boolean, default: false },
    isTopStory: { type: Boolean, default: false },

    category: { type: Schema.Types.ObjectId, ref: "Category" },
    subCategory: { type: Schema.Types.ObjectId, ref: "SubCategory" },
    tags: [{ type: Schema.Types.ObjectId, ref: "Tag" }],
    topics: [String],
    relatedStories: [RelatedLinkSchema],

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
      ogImage: String,
    },

    views: { type: Number, default: 0 },
    savedCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["draft", "approved", "published", "drop", "editing"],
      default: "draft",
    },

    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    publishDate: Date,
  },
  { timestamps: true }
);

ReportSchema.add(seoContentFields);
applySeoContentVirtuals(ReportSchema);

ReportSchema.pre("validate", function syncReportSeoFields(next) {
  applySeoContentDefaults(this, "Report");
  next();
});

ReportSchema.index(
  {
    title: "text",
    subtitle: "text",
    summary: "text",
    body: "text",
    richText: "text",
    "seo.focusKeyword": "text",
    "seo.metaTitle": "text",
  },
  {
    name: "report_fulltext",
    weights: { title: 10, "seo.metaTitle": 8, subtitle: 5, "seo.focusKeyword": 5, summary: 3, body: 1, richText: 1 },
  }
);

module.exports = mongoose.model("Report", ReportSchema);
