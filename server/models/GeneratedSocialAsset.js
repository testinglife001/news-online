const mongoose = require("mongoose");
const { Schema } = mongoose;

const GeneratedSocialAssetSchema = new Schema(
  {
    contentRef: { type: Schema.Types.ObjectId, refPath: "contentModel", index: true },
    contentModel: { type: String, enum: ["Content", "News", "Report", "Article"], default: "Content" },
    kind: {
      type: String,
      enum: ["caption", "image_prompt", "image", "video", "video_script", "voiceover_script", "video_plan", "thumbnail"],
      required: true,
      index: true,
    },
    provider: { type: String, trim: true, default: "local-template" },
    status: {
      type: String,
      enum: ["draft", "ready", "failed"],
      default: "ready",
      index: true,
    },
    title: { type: String, trim: true },
    text: { type: String },
    url: { type: String, trim: true },
    mimeType: { type: String, trim: true },
    aspectRatio: { type: String, trim: true },
    prompt: { type: String },
    metadata: Schema.Types.Mixed,
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

GeneratedSocialAssetSchema.index({ contentRef: 1, kind: 1, createdAt: -1 });

module.exports = mongoose.models.GeneratedSocialAsset || mongoose.model("GeneratedSocialAsset", GeneratedSocialAssetSchema);
