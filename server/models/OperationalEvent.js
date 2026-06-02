const mongoose = require("mongoose");
const { Schema } = mongoose;

const OperationalEventSchema = new Schema(
  {
    type: {
      type: String,
      enum: [
        "publish",
        "schedule",
        "workflow",
        "rollback",
        "slug_collision",
        "ai_fallback",
        "upload_failure",
        "scheduler_failure",
        "workflow_failure",
        "save_failure",
      ],
      required: true,
      index: true,
    },
    severity: {
      type: String,
      enum: ["info", "warning", "error"],
      default: "info",
      index: true,
    },
    contentType: String,
    contentId: String,
    message: String,
    actor: {
      id: { type: Schema.Types.ObjectId, ref: "User" },
      name: String,
      role: String,
    },
    metadata: Schema.Types.Mixed,
  },
  { timestamps: true }
);

OperationalEventSchema.index({ createdAt: -1 });
OperationalEventSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model("OperationalEvent", OperationalEventSchema);
