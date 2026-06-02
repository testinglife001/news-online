const mongoose = require("mongoose");
const { Schema } = mongoose;

const EditorAiAuditSchema = new Schema(
  {
    user: {
      id: { type: Schema.Types.ObjectId, ref: "User" },
      name: String,
      role: String,
    },
    contentType: { type: String, enum: ["report", "news", "generic"], default: "generic" },
    contentId: { type: String, default: "" },
    blockId: { type: String, default: "" },
    task: { type: String, required: true },
    source: { type: String, enum: ["provider", "fallback"], required: true },
    applyMode: { type: String, default: "preview" },
    promptMeta: {
      tone: String,
      textLength: Number,
      promptLength: Number,
      titleLength: Number,
    },
    resultMeta: {
      outputLength: Number,
      fields: [String],
    },
  },
  { timestamps: true }
);

EditorAiAuditSchema.index({ "user.id": 1, createdAt: -1 });

module.exports = mongoose.model("EditorAiAudit", EditorAiAuditSchema);
