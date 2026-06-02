const mongoose = require("mongoose");

const SourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    feedUrl: { type: String, required: true, trim: true, unique: true },
    type: { type: String, enum: ["rss", "atom", "json", "newsapi"], default: "rss", index: true },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
    category: { type: String, trim: true, index: true },
    language: { type: String, trim: true, default: "en", index: true },
    country: { type: String, trim: true },
    trustLevel: {
      type: String,
      enum: ["high", "medium", "low", "unknown"],
      default: "unknown",
      index: true,
    },
    editorialNotes: { type: String, trim: true },
    defaultTags: [{ type: String, trim: true, lowercase: true }],
    lastFetchedAt: { type: Date },
    lastError: { type: String },
    fetchStats: {
      fetched: { type: Number, default: 0 },
      imported: { type: Number, default: 0 },
      duplicates: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

SourceSchema.index({ status: 1, type: 1, category: 1 });

module.exports = mongoose.model("Source", SourceSchema);
