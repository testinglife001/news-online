// 📁 controllers/categoryController.js
const Category = require("../models/Category");
const slugify = require("slugify");

exports.create = async (req, res) => {
  const cat = await Category.create({
    name: req.body.name,
    slug: slugify(req.body.name, { lower: true }),
  });
  res.json(cat);
};

exports.getAll = async (req, res) => {
  const data = await Category.find().sort({ createdAt: -1 });
  res.json(data);
};

exports.getSingle = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).json({ message: "Category not found" });
  res.json(category);
};

exports.update = async (req, res) => {
  const cat = await Category.findByIdAndUpdate(
    req.params.id,
    {
      name: req.body.name,
      slug: slugify(req.body.name, { lower: true }),
    },
    { new: true }
  );
  res.json(cat);
};

exports.remove = async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
};


exports.getPublicCategories = async (req, res) => {
  const categories = await Category.find({})
    .sort({ order: 1 })
    .select("name slug");

  res.json(categories);
};
