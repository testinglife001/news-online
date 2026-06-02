const mongoose = require("mongoose");
const { Schema } = mongoose;

const ContentVersionSchema = new Schema(
  {
    contentType: {
      type: String,
      enum: ["report", "news"],
      required: true,
      index: true,
    },
    contentId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    version: { type: Number, required: true },
    action: {
      type: String,
      enum: ["create", "update", "status-change", "rollback"],
      default: "update",
    },
    actor: {
      id: { type: Schema.Types.ObjectId, ref: "User" },
      name: String,
      role: String,
    },
    note: String,
    source: {
      type: String,
      enum: ["manual", "autosave", "workflow", "rollback", "system"],
      default: "manual",
    },
    diff: {
      changedFields: [String],
      blockCountBefore: Number,
      blockCountAfter: Number,
      bodyLengthBefore: Number,
      bodyLengthAfter: Number,
    },
    snapshot: Schema.Types.Mixed,
  },
  { timestamps: true }
);

ContentVersionSchema.index({ contentType: 1, contentId: 1, version: -1 });

module.exports = mongoose.model("ContentVersion", ContentVersionSchema);
