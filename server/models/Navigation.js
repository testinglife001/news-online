// 📁 models/Navigation.js

const mongoose = require("mongoose");
const { Schema } = mongoose;

const SubNavSchema = new Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true },
  column: { type: Number, default: 1 } // for mega layout grouping
});

const NavItemSchema = new Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true },
  order: { type: Number, default: 0 },
  showInTop: { type: Boolean, default: true },
  subItems: [SubNavSchema]
});

const NavigationSchema = new Schema(
  {
    name: { type: String, default: "Main" },
    items: [NavItemSchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model("Navigation", NavigationSchema);
