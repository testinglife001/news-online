// 📁 models/HomeSection.js
const mongoose = require("mongoose");

module.exports = mongoose.model(
  "HomeSection",
  new mongoose.Schema(
    {
      title: String, // "Top Stories", "US & Canada", etc
      key: { type: String, unique: true }, // top, sport, world etc
      items: [
        {
          refType: {
            type: String,
            enum: ["Report", "News"]
          },
          refId: {
            type: mongoose.Schema.Types.ObjectId,
            refPath: "items.refType"
          }
        }
      ],
      order: Number,
      isActive: { type: Boolean, default: true }
    },
    { timestamps: true }
  )
);
