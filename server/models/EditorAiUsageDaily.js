const mongoose = require("mongoose");
const { Schema } = mongoose;

const EditorAiUsageDailySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    day: { type: String, required: true, index: true }, // YYYY-MM-DD
    count: { type: Number, default: 0 },
  },
  { timestamps: true }
);

EditorAiUsageDailySchema.index({ userId: 1, day: 1 }, { unique: true });

module.exports = mongoose.model("EditorAiUsageDaily", EditorAiUsageDailySchema);
