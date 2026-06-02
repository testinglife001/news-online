const express = require("express");
const controller = require("../controllers/article.controller");
const { auth, authorOnly } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", controller.list);
router.post("/", auth, authorOnly, controller.create);
router.get("/:slug", controller.getBySlug);
router.put("/:id", auth, authorOnly, controller.update);
router.patch("/:id", auth, authorOnly, controller.update);
router.delete("/:id", auth, authorOnly, controller.remove);
router.post("/:id/publish", auth, authorOnly, controller.publish);

module.exports = router;
