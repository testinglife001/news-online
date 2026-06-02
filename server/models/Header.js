// 📁 models/Header.js
const mongoose = require("mongoose");
const { Schema } = mongoose;

const HeaderItemSchema = new Schema({
  title: String,
  slug: String,
  link: String,
  order: Number,

  children: [
    {
      title: String,
      slug: String,
      link: String,
      order: Number
    }
  ]
});

const HeaderSchema = new Schema({
  location: {
    type: String,
    enum: ["header", "footer"],
    default: "header"
  },
  items: [HeaderItemSchema]
});

module.exports = mongoose.model("Header", HeaderSchema);
 