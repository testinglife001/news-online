// 📁 models/BreakingNews.js
const mongoose = require("mongoose");

const BreakingNewsSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true },
    isLive: { type: Boolean, default: false },
    priority: { type: Number, default: 0 },
    expiresAt: Date
  },
  { timestamps: true }
);

module.exports = mongoose.model("BreakingNews", BreakingNewsSchema);
