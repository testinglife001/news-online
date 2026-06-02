// 📁 routes/categoryRoutes.js
const router = require("express").Router();
const c = require("../controllers/categoryController");
const { auth, authorOnly } = require("../middlewares/authMiddleware");

router.get("/all", c.getAll);
router.get("/public", c.getPublicCategories);
router.get("/:id", c.getSingle);

router.post("/", auth, authorOnly, c.create);
router.put("/:id", auth, authorOnly, c.update);
router.delete("/:id", auth, authorOnly, c.remove);

module.exports = router;

