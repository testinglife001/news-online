const mongoose = require("mongoose");

const IngestedStorySchema = new mongoose.Schema(
  {
    source: { type: mongoose.Schema.Types.ObjectId, ref: "Source", index: true },
    sourceName: { type: String, trim: true, index: true },
    sourceUrl: { type: String, required: true, trim: true },
    sourceDomain: { type: String, trim: true, lowercase: true, index: true },
    externalId: { type: String, trim: true, index: true },
    title: { type: String, required: true, trim: true, index: true },
    normalizedTitle: { type: String, required: true, trim: true, lowercase: true, index: true },
    summary: { type: String, trim: true },
    imageUrl: { type: String, trim: true },
    author: { type: String, trim: true },
    publishedAt: { type: Date, index: true },
    category: { type: String, trim: true, index: true },
    language: { type: String, trim: true, default: "en" },
    country: { type: String, trim: true },
    tags: [{ type: String, trim: true, lowercase: true }],
    ingestionStatus: {
      type: String,
      enum: ["imported", "duplicate", "needs_fact_check", "verified", "rejected"],
      default: "imported",
      index: true,
    },
    duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: "IngestedStory" },
    duplicateReason: { type: String, trim: true },
    factCheck: {
      status: {
        type: String,
        enum: ["pending", "passed", "failed"],
        default: "pending",
      },
      checkedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      checkedAt: Date,
      notes: { type: String, trim: true },
    },
    generatedPackage: {
      manifest: mongoose.Schema.Types.Mixed,
      generatedAt: Date,
      generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
    raw: mongoose.Schema.Types.Mixed,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

IngestedStorySchema.index({ sourceUrl: 1 }, { unique: true });
IngestedStorySchema.index({ normalizedTitle: 1, sourceDomain: 1 });
IngestedStorySchema.index({ ingestionStatus: 1, updatedAt: -1 });
IngestedStorySchema.index({ title: "text", summary: "text", sourceName: "text" });

module.exports = mongoose.models.IngestedStory || mongoose.model("IngestedStory", IngestedStorySchema);
