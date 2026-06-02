// 📦 SUBCATEGORY CONTROLLER
// 📁 controllers/subCategoryController.js
const SubCategory = require("../models/SubCategory");
const slugify = require("slugify");

exports.create = async (req, res) => {
  const sub = await SubCategory.create({
    name: req.body.name,
    category: req.body.category,
    slug: slugify(req.body.name, { lower: true }),
  });
  res.json(sub);
};

exports.getAll = async (req, res) => {
  const subs = await SubCategory.find().populate("category");
  res.json(subs);
};

exports.getSingle = async (req, res) => {
  const sub = await SubCategory.findById(req.params.id).populate("category");
  if (!sub) return res.status(404).json({ message: "Subcategory not found" });
  res.json(sub);
};

exports.update = async (req, res) => {
  const sub = await SubCategory.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true }
  );
  res.json(sub);
};

exports.remove = async (req, res) => {
  await SubCategory.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
};


