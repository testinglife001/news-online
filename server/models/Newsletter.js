const mongoose = require("mongoose");
const { Schema } = mongoose;

const NewsletterSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email format"],
    },
    name: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    status: {
      type: String,
      enum: ["subscribed", "unsubscribed", "bounced"],
      default: "subscribed",
      index: true,
    },
    subscribedAt: {
      type: Date,
      default: Date.now,
    },
    unsubscribedAt: Date,
    source: {
      type: String,
      enum: ["homepage", "article", "popup", "admin", "other"],
      default: "homepage",
    },
    ipAddress: String,
    userAgent: String,
    confirmToken: {
      type: String,
      default: undefined,
    },
  },
  { timestamps: true }
);

NewsletterSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Newsletter", NewsletterSchema);
