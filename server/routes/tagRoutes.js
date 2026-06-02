// 📁 routes/tagRoutes.js
const router = require("express").Router();
const t = require("../controllers/tagController");
const { auth, authorOnly } = require("../middlewares/authMiddleware");

router.get("/all", t.getAll);
router.get("/search", t.search);
router.get("/:id", t.getSingle);

router.post("/", auth, authorOnly, t.create);
router.put("/:id", auth, authorOnly, t.update);
router.delete("/:id", auth, authorOnly, t.delete);

module.exports = router;
