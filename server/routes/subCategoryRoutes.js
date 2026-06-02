// 📁 routes/subCategoryRoutes.js
const router = require("express").Router();
const s = require("../controllers/subCategoryController");
const { auth, authorOnly } = require("../middlewares/authMiddleware");
const SubCategory = require("../models/SubCategory");

router.get("/all", s.getAll);
router.get("/category/:categoryId", async (req, res) => {
  const subcats = await SubCategory.find({ category: req.params.categoryId });
  res.json(subcats);
});
router.get("/:id", s.getSingle);

router.post("/", auth, authorOnly, s.create);
router.put("/:id", auth, authorOnly, s.update);
router.delete("/:id", auth, authorOnly, s.remove);

module.exports = router;


