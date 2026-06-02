const express = require("express");
const controller = require("../controllers/seoContent.controller");
const { auth, adminOnly } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", controller.listContent);
router.get("/:idOrSlug", controller.getContent);

router.post("/", auth, adminOnly, controller.createContent);
router.patch("/:id", auth, adminOnly, controller.updateContent);
router.delete("/:id", auth, adminOnly, controller.deleteContent);
router.post("/:id/schema", auth, adminOnly, controller.generateSchema);

module.exports = router;
