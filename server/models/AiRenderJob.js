const mongoose = require("mongoose");
const { Schema } = mongoose;

const RenderOutputSchema = new Schema(
  {
    kind: {
      type: String,
      enum: ["manifest", "storyboard", "transcript", "captions", "thumbnail", "video", "audio", "html-preview"],
      required: true,
    },
    path: { type: String, trim: true },
    url: { type: String, trim: true },
    mimeType: { type: String, trim: true },
    sizeBytes: { type: Number, default: 0 },
    provider: { type: String, trim: true },
    command: { type: String, trim: true },
    metadata: Schema.Types.Mixed,
  },
  { _id: false }
);

const AiRenderJobSchema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: "AiNewsStudioProject", required: true, index: true },
    status: {
      type: String,
      enum: ["queued", "running", "succeeded", "failed", "cancelled"],
      default: "queued",
      index: true,
    },
    engine: {
      type: String,
      enum: ["local-artifact", "ffmpeg", "remotion"],
      default: "local-artifact",
      index: true,
    },
    runAt: { type: Date, default: Date.now, index: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 3 },
    outputDir: { type: String, trim: true },
    publicBaseUrl: { type: String, trim: true },
    outputs: [RenderOutputSchema],
    renderCommand: { type: String, trim: true },
    manifest: Schema.Types.Mixed,
    errorMessage: { type: String, trim: true },
    lockedAt: Date,
    finishedAt: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

AiRenderJobSchema.index({ status: 1, runAt: 1, engine: 1 });

module.exports = mongoose.models.AiRenderJob || mongoose.model("AiRenderJob", AiRenderJobSchema);
