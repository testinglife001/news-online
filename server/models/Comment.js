const mongoose = require("mongoose");
const { Schema } = mongoose;

const CommentSchema = new Schema(
  {
    article: {
      type: Schema.Types.ObjectId,
      ref: "Report",
      required: true,
    },
    articleSlug: {
      type: String,
      required: true,
      index: true,
    },
    articleTitle: String,
    author: {
      type: String,
      default: "Reader",
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    parent: {
      type: Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
    },
    ipAddress: String,
    userAgent: String,
    moderatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    moderatedAt: Date,
  },
  { timestamps: true }
);

CommentSchema.index({ article: 1, status: 1 });
CommentSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Comment", CommentSchema);
