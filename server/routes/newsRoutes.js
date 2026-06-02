const router = require("express").Router();
const news = require("../controllers/newsController");
const { auth, authorOnly, adminOnly } = require("../middlewares/authMiddleware");
const { validateObjectIdParam } = require("../middlewares/objectId");

router.get("/public", news.getPublic);
router.get("/public/:slug", news.getPublicBySlug);
router.get("/preview/all", auth, news.getPreviewAll);
router.get("/:id", auth, validateObjectIdParam("id"), news.getById);
router.get("/:id/versions", auth, validateObjectIdParam("id"), news.getVersionHistory);

router.post("/", auth, authorOnly, news.create);
router.put("/:id", auth, authorOnly, validateObjectIdParam("id"), news.update);
router.post(
  "/:id/rollback/:versionId",
  auth,
  authorOnly,
  validateObjectIdParam("id"),
  validateObjectIdParam("versionId"),
  news.rollbackToVersion
);

router.patch("/:id/status", auth, adminOnly, validateObjectIdParam("id"), news.updateStatus);
router.delete("/:id", auth, adminOnly, validateObjectIdParam("id"), news.remove);

module.exports = router;
