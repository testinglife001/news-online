const mongoose = require("mongoose");
const { Schema } = mongoose;

const CMSAuditLogSchema = new Schema(
  {
    configType: {
      type: String,
      enum: ["navigation", "home"],
      required: true,
      index: true,
    },
    configId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    action: {
      type: String,
      enum: [
        "draft_created",
        "draft_updated",
        "published",
        "archived",
        "restored",
      ],
      required: true,
      index: true,
    },
    actor: { type: Schema.Types.ObjectId, ref: "User", default: null },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CMSAuditLog", CMSAuditLogSchema);
