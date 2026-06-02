// 🏷 TAG CONTROLLER (BBC TAG SEARCH)
// 📁 controllers/tagController.js
const Tag = require("../models/Tag");
const slugify = require("slugify");

exports.create = async (req, res) => {
  const tag = await Tag.create({
    name: req.body.name,
    slug: slugify(req.body.name, { lower: true }),
  });
  res.json(tag);
};

exports.search = async (req, res) => {
  const q = req.query.q;
  if (!q) return res.json([]);

  const tags = await Tag.find({
    name: { $regex: `^${q}`, $options: "i" },
  }).limit(10);

  res.json(tags);
};

exports.getAll = async (req, res) => {
  try {
    const tags = await Tag.find();
    res.json(tags);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch tags" });
  }
};

exports.getSingle = async (req, res) => {
  try {
    const tag = await Tag.findById(req.params.id);
    if (!tag) return res.status(404).json({ message: "Tag not found" });
    res.json(tag);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.update = async (req, res) => {
  try {
    const tag = await Tag.findByIdAndUpdate(
      req.params.id,
      { name: req.body.name, slug: slugify(req.body.name, { lower: true }) },
      { new: true }
    );
    if (!tag) return res.status(404).json({ message: "Tag not found" });
    res.json(tag);
  } catch (err) {
    res.status(500).json({ message: "Failed to update tag" });
  }
};

// 📁 controllers/tagController.js
exports.delete = async (req, res) => {
  try {
    const tag = await Tag.findByIdAndDelete(req.params.id);
    if (!tag) return res.status(404).json({ message: "Tag not found" });
    res.json({ message: "Tag deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete tag" });
  }
};
