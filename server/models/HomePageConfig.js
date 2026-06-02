const mongoose = require("mongoose");
const { Schema } = mongoose;

const ManualContentItemSchema = new Schema(
  {
    refType: {
      type: String,
      enum: ["Report", "News"],
      required: true,
    },
    refId: {
      type: Schema.Types.ObjectId,
      required: true,
      refPath: "refType",
    },
    labelOverride: { type: String, trim: true, default: "" },
    summaryOverride: { type: String, trim: true, default: "" },
    imageOverride: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
    isPinned: { type: Boolean, default: false },
  },
  { _id: true }
);

const HomePageSectionSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    key: { type: String, required: true, trim: true },
    sectionType: {
      type: String,
      enum: [
        "hero",
        "breaking",
        "topStories",
        "categoryFeed",
        "subCategoryFeed",
        "tagFeed",
        "manualReports",
        "manualNews",
        "mixedManual",
        "adBanner",
        "newsletter",
        "htmlBlock",
      ],
      required: true,
      default: "categoryFeed",
    },
    layout: {
      type: String,
      enum: [
        "hero-large",
        "hero-split",
        "grid-2",
        "grid-3",
        "grid-4",
        "list",
        "carousel",
        "two-column",
        "sidebar",
        "compact-strip",
        "banner",
      ],
      default: "grid-3",
    },
    category: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    subCategory: { type: Schema.Types.ObjectId, ref: "SubCategory", default: null },
    tag: { type: Schema.Types.ObjectId, ref: "Tag", default: null },
    items: [ManualContentItemSchema],
    order: { type: Number, default: 0 },
    limit: { type: Number, default: 6, min: 1, max: 24 },
    isActive: { type: Boolean, default: true },
    showImages: { type: Boolean, default: true },
    showSummary: { type: Boolean, default: true },
    showCategoryLabel: { type: Boolean, default: true },
    showPublishDate: { type: Boolean, default: true },
    showAuthor: { type: Boolean, default: false },
    ad: {
      imageUrl: { type: String, trim: true, default: "" },
      linkUrl: { type: String, trim: true, default: "" },
      alt: { type: String, trim: true, default: "" },
      sponsorName: { type: String, trim: true, default: "" },
    },
    newsletter: {
      heading: { type: String, trim: true, default: "" },
      description: { type: String, trim: true, default: "" },
      buttonLabel: { type: String, trim: true, default: "Subscribe" },
      actionUrl: { type: String, trim: true, default: "" },
    },
    customHtml: { type: String, default: "" },
  },
  { _id: true }
);

const HomePageConfigSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, default: "Default Homepage" },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },
    isActive: { type: Boolean, default: false, index: true },
    theme: {
      type: String,
      enum: ["classic", "magazine", "breaking-news", "minimal", "feature-led"],
      default: "magazine",
    },
    seo: {
      title: { type: String, trim: true, default: "" },
      description: { type: String, trim: true, default: "" },
      keywords: [{ type: String, trim: true }],
      ogImage: { type: String, trim: true, default: "" },
    },
    globalSettings: {
      showBreakingTicker: { type: Boolean, default: true },
      showStickyCategoryBar: { type: Boolean, default: true },
      showNewsletterPopup: { type: Boolean, default: false },
      maxHomepageItems: { type: Number, default: 48 },
    },
    sections: [HomePageSectionSchema],
    previewToken: { type: String, trim: true, default: "" },
    version: { type: Number, default: 1 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

HomePageConfigSchema.index(
  { status: 1, isActive: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "published", isActive: true },
  }
);

HomePageConfigSchema.index({ "sections.key": 1 });

module.exports = mongoose.model("HomePageConfig", HomePageConfigSchema);
