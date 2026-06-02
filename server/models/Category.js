// // 📁 models/Category.js
const mongoose = require("mongoose");

module.exports = mongoose.model(
  "Category",
  new mongoose.Schema(
    {
      name: { type: String, required: true, unique: true },
      slug: { type: String, unique: true },
    },
    { timestamps: true }
  )
);
