const mongoose = require("mongoose");
const { Schema } = mongoose;

const SocialPostSchema = new Schema(
  {
    contentRef: { type: Schema.Types.ObjectId, refPath: "contentModel", index: true },
    contentModel: { type: String, enum: ["Content", "News", "Report", "Article"], default: "Content" },
    renderJob: { type: Schema.Types.ObjectId, ref: "AiRenderJob", index: true },
    studioProject: { type: Schema.Types.ObjectId, ref: "AiNewsStudioProject", index: true },
    account: { type: Schema.Types.ObjectId, ref: "SocialAccount", index: true },
    provider: {
      type: String,
      enum: ["facebook", "youtube"],
      required: true,
      index: true,
    },
    format: {
      type: String,
      enum: ["text", "image", "video", "short", "reel"],
      default: "text",
      index: true,
    },
    status: {
      type: String,
      enum: ["draft", "scheduled", "publishing", "published", "failed", "cancelled"],
      default: "draft",
      index: true,
    },
    title: { type: String, trim: true },
    caption: { type: String, trim: true },
    hashtags: [{ type: String, trim: true }],
    linkUrl: { type: String, trim: true },
    mediaUrls: [{ type: String, trim: true }],
    assetRefs: [{ type: Schema.Types.ObjectId, ref: "GeneratedSocialAsset" }],
    scheduledFor: { type: Date, index: true },
    publishedAt: Date,
    platformPostId: { type: String, trim: true },
    platformUrl: { type: String, trim: true },
    failureReason: { type: String, trim: true },
    approval: {
      status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
      reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
      reviewedAt: Date,
      notes: String,
    },
    generatedBy: { type: String, trim: true, default: "local-template" },
    metadata: Schema.Types.Mixed,
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

SocialPostSchema.index({ provider: 1, status: 1, scheduledFor: 1 });

module.exports = mongoose.models.SocialPost || mongoose.model("SocialPost", SocialPostSchema);
