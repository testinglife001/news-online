// 📁 controllers/breakingController.js
const BreakingNews = require("../models/BreakingNews");

/* =============================
   GET ACTIVE BREAKING NEWS
============================= */
exports.getBreaking = async (req, res) => {
  const now = new Date();

  const breaking = await BreakingNews.find({
    $or: [
      { expiresAt: { $exists: false } },
      { expiresAt: { $gt: now } }
    ]
  })
    .sort({ priority: -1, createdAt: -1 })
    .limit(10);

  res.json(breaking);
};

/* =============================
   ADMIN CREATE
============================= */
exports.createBreaking = async (req, res) => {
  const item = await BreakingNews.create(req.body);
  res.json(item);
};

/* =============================
   ADMIN UPDATE
============================= */
exports.updateBreaking = async (req, res) => {
  const item = await BreakingNews.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!item) return res.status(404).json({ message: "Not found" });
  res.json(item);
};

/* =============================
   ADMIN DELETE
============================= */
exports.deleteBreaking = async (req, res) => {
  await BreakingNews.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
};
