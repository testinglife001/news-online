const mongoose = require("mongoose");
const { Schema } = mongoose;

const NavItemSchema = new Schema(
  {
    label: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["category", "subcategory", "tag", "custom", "page"],
      default: "custom",
      required: true,
    },
    url: { type: String, trim: true, default: "" },
    pageKey: { type: String, trim: true, default: "" },
    category: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    subCategory: { type: Schema.Types.ObjectId, ref: "SubCategory", default: null },
    tag: { type: Schema.Types.ObjectId, ref: "Tag", default: null },
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
    openInNewTab: { type: Boolean, default: false },
    badgeText: { type: String, trim: true, default: "" },
    badgeTone: {
      type: String,
      enum: ["none", "new", "live", "hot", "sponsored"],
      default: "none",
    },
    children: [],
  },
  { _id: true }
);

NavItemSchema.add({ children: [NavItemSchema] });

const NavigationConfigSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, default: "Main Navigation" },
    location: {
      type: String,
      enum: ["header", "footer", "mobile", "utility"],
      default: "header",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },
    isActive: { type: Boolean, default: false, index: true },
    items: [NavItemSchema],
    settings: {
      showLogo: { type: Boolean, default: true },
      showSearch: { type: Boolean, default: true },
      showAuthLinks: { type: Boolean, default: true },
      sticky: { type: Boolean, default: true },
      maxDepth: { type: Number, default: 2 },
    },
    previewToken: { type: String, trim: true, default: "" },
    version: { type: Number, default: 1 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

NavigationConfigSchema.index(
  { location: 1, status: 1, isActive: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "published", isActive: true },
  }
);

module.exports = mongoose.model("NavigationConfig", NavigationConfigSchema);
