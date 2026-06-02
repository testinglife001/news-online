const mongoose = require("mongoose");
const { Schema } = mongoose;

const SocialPublishJobSchema = new Schema(
  {
    post: { type: Schema.Types.ObjectId, ref: "SocialPost", required: true, index: true },
    provider: {
      type: String,
      enum: ["facebook", "youtube"],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["queued", "running", "succeeded", "failed", "cancelled"],
      default: "queued",
      index: true,
    },
    runAt: { type: Date, default: Date.now, index: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 3 },
    dryRun: { type: Boolean, default: true },
    uploadStatus: {
      type: String,
      enum: ["queued", "uploading", "processing", "published", "failed"],
      default: "queued",
      index: true,
    },
    uploadSessionUri: { type: String, trim: true },
    mediaUrl: { type: String, trim: true },
    uploadEvents: [{
      status: { type: String, trim: true },
      at: { type: Date, default: Date.now },
      message: { type: String, trim: true },
      dryRun: Boolean,
    }],
    requestPayload: Schema.Types.Mixed,
    uploadPayload: Schema.Types.Mixed,
    responsePayload: Schema.Types.Mixed,
    uploadResponse: Schema.Types.Mixed,
    errorMessage: { type: String, trim: true },
    lockedAt: Date,
    finishedAt: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

SocialPublishJobSchema.index({ status: 1, runAt: 1, provider: 1 });

module.exports = mongoose.models.SocialPublishJob || mongoose.model("SocialPublishJob", SocialPublishJobSchema);
