const mongoose = require("mongoose");
const { Schema } = mongoose;

const SocialAccountSchema = new Schema(
  {
    provider: {
      type: String,
      enum: ["facebook", "youtube"],
      required: true,
      index: true,
    },
    displayName: { type: String, required: true, trim: true },
    accountId: { type: String, trim: true, index: true },
    pageId: { type: String, trim: true },
    channelId: { type: String, trim: true },
    handle: { type: String, trim: true },
    status: {
      type: String,
      enum: ["draft", "connected", "needs_review", "disabled"],
      default: "draft",
      index: true,
    },
    scopes: [{ type: String, trim: true }],
    tokenRef: { type: String, trim: true },
    lastConnectedAt: Date,
    lastPublishAt: Date,
    metadata: Schema.Types.Mixed,
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

SocialAccountSchema.index({ provider: 1, accountId: 1 }, { unique: true, sparse: true });

module.exports = mongoose.models.SocialAccount || mongoose.model("SocialAccount", SocialAccountSchema);
