const mongoose = require("mongoose");
const { Schema } = mongoose;

const AiPresenterProfileSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
    persona: { type: String, trim: true, default: "neutral newsroom presenter" },
    presenterType: {
      type: String,
      enum: ["faceless", "ai-influencer", "news-presenter"],
      default: "faceless",
      index: true,
    },
    contentNiche: { type: String, trim: true, default: "news" },
    targetAudience: { type: String, trim: true, default: "general public" },
    platformPersona: {
      tone: { type: String, trim: true, default: "calm, factual, concise" },
      catchphrase: { type: String, trim: true },
      wardrobePrompt: { type: String, trim: true },
      studioPrompt: { type: String, trim: true },
      postingStyle: { type: String, trim: true, default: "short factual explainers with clear source attribution" },
    },
    disclosure: {
      type: String,
      trim: true,
      default: "This segment uses an AI-generated presenter and editorial review.",
    },
    language: { type: String, trim: true, default: "en" },
    voiceProvider: { type: String, trim: true, default: "local-tts" },
    voiceId: { type: String, trim: true, default: "neutral" },
    avatarProvider: { type: String, trim: true, default: "local-image" },
    avatarPrompt: { type: String, trim: true },
    avatarImageUrl: { type: String, trim: true },
    visualStyle: { type: String, trim: true, default: "clean editorial studio" },
    brandColors: [{ type: String, trim: true }],
    lowerThirdTemplate: { type: String, trim: true, default: "standard" },
    safeUsePolicy: {
      allowRealPersonLikeness: { type: Boolean, default: false },
      requireDisclosure: { type: Boolean, default: true },
      requireEditorialApproval: { type: Boolean, default: true },
      requireSourceAttribution: { type: Boolean, default: true },
      forbidMedicalLegalFinancialAdvice: { type: Boolean, default: true },
    },
    status: {
      type: String,
      enum: ["draft", "active", "disabled"],
      default: "draft",
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.models.AiPresenterProfile || mongoose.model("AiPresenterProfile", AiPresenterProfileSchema);
