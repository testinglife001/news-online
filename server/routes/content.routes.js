const express = require("express");
const {
  listContent,
  getContent,
  createContent,
  updateContent,
} = require("../controllers/content.controller");
const { auth, authorOnly } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", listContent);
router.get("/:slug", getContent);

router.post("/", auth, authorOnly, createContent);
router.post("/:kind", auth, authorOnly, createContent);
router.patch("/:id", auth, authorOnly, updateContent);

module.exports = router;
