// // 📁 models/SubCategory.js
const mongoose = require("mongoose");

module.exports = mongoose.model(
  "SubCategory",
  new mongoose.Schema(
    {
      name: { type: String, required: true },
      slug: String,
      category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
        required: true,
      },
    },
    { timestamps: true }
  )
);
