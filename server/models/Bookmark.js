const mongoose = require("mongoose");
const { Schema } = mongoose;

const BookmarkSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    article: {
      type: Schema.Types.ObjectId,
      ref: "Report",
    },
    slug: {
      type: String,
      required: true,
    },
    title: String,
    kind: {
      type: String,
      enum: ["report", "news", "content"],
      default: "report",
    },
    image: String,
  },
  { timestamps: true }
);

BookmarkSchema.index({ user: 1, slug: 1 }, { unique: true });

module.exports = mongoose.model("Bookmark", BookmarkSchema);
