const { Schema, model } = require("mongoose");

const redirectSchema = new Schema(
  {
    from: { type: String, required: true, trim: true, unique: true },
    to: { type: String, required: true, trim: true },
    statusCode: { type: Number, default: 301, enum: [301, 302] },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = model("Redirect", redirectSchema);
