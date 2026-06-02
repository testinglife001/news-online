const mongoose = require("mongoose");
const { Schema } = mongoose;

const MediaAssetSchema = new Schema(
  {
    url: { type: String, required: true, index: true },
    publicId: String,
    filename: String,
    mimeType: String,
    size: Number,
    width: Number,
    height: Number,
    alt: String,
    caption: String,
    credit: String,
    sourceUrl: String,
    license: String,
    focalPoint: { type: String, default: "center" },
    cropX: { type: Number, default: 50 },
    cropY: { type: Number, default: 50 },
    zoom: { type: Number, default: 100 },
    rotate: { type: Number, default: 0 },
    displayWidth: { type: Number, default: 760 },
    aspectRatio: { type: String, default: "auto" },
    tags: [String],
    usageCount: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MediaAsset", MediaAssetSchema);
