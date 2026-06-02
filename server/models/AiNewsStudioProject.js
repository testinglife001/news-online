const mongoose = require("mongoose");
const { Schema } = mongoose;

const SceneSchema = new Schema(
  {
    order: { type: Number, required: true },
    title: { type: String, trim: true },
    narration: { type: String, trim: true },
    visualPrompt: { type: String, trim: true },
    brollPrompt: { type: String, trim: true },
    lowerThird: { type: String, trim: true },
    durationSeconds: { type: Number, default: 8 },
    assetUrl: { type: String, trim: true },
  },
  { _id: false }
);

const AiNewsStudioProjectSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, index: true },
    contentRef: { type: Schema.Types.ObjectId, refPath: "contentModel", index: true },
    contentModel: { type: String, enum: ["Content", "News", "Report", "Article"], default: "Content" },
    presenter: { type: Schema.Types.ObjectId, ref: "AiPresenterProfile" },
    presenterMode: {
      type: String,
      enum: ["faceless", "ai-influencer", "news-presenter"],
      default: "faceless",
      index: true,
    },
    format: {
      type: String,
      enum: ["short", "reel", "youtube", "image-post", "voiceover"],
      default: "short",
      index: true,
    },
    status: {
      type: String,
      enum: ["draft", "generated", "approved", "render_queued", "rendered", "failed"],
      default: "draft",
      index: true,
    },
    headline: { type: String, trim: true },
    summary: { type: String, trim: true },
    hook: { type: String, trim: true },
    caption: { type: String, trim: true },
    hashtags: [{ type: String, trim: true }],
    voiceoverScript: { type: String, trim: true },
    imagePrompt: { type: String, trim: true },
    thumbnailPrompt: { type: String, trim: true },
    scenes: [SceneSchema],
    aspectRatio: { type: String, trim: true, default: "9:16" },
    targetDurationSeconds: { type: Number, default: 60 },
    disclosure: { type: String, trim: true },
    influencerPlan: {
      personaName: String,
      niche: String,
      audience: String,
      tone: String,
      avatarPrompt: String,
      studioPrompt: String,
      visualIdentity: Schema.Types.Mixed,
      complianceNotes: [String],
    },
    review: {
      status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
      notes: String,
      reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
      reviewedAt: Date,
    },
    renderPlan: Schema.Types.Mixed,
    output: {
      videoUrl: String,
      thumbnailUrl: String,
      audioUrl: String,
      transcriptUrl: String,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

AiNewsStudioProjectSchema.index({ status: 1, format: 1, updatedAt: -1 });

module.exports = mongoose.models.AiNewsStudioProject || mongoose.model("AiNewsStudioProject", AiNewsStudioProjectSchema);
