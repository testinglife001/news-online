const router = require("express").Router();
const mediaAsset = require("../controllers/mediaAssetController");
const { auth, authorOnly } = require("../middlewares/authMiddleware");
const { validateObjectIdParam } = require("../middlewares/objectId");

router.put("/bulk-seo", auth, authorOnly, mediaAsset.bulkUpdateSeo);
router.get("/", auth, mediaAsset.listMediaAssets);
router.get("/stats", auth, mediaAsset.mediaStats);
router.get("/:id", auth, validateObjectIdParam("id"), mediaAsset.getMediaAsset);
router.post("/", auth, authorOnly, mediaAsset.createMediaAsset);
router.put("/:id", auth, authorOnly, validateObjectIdParam("id"), mediaAsset.updateMediaAsset);
router.delete("/:id", auth, authorOnly, validateObjectIdParam("id"), mediaAsset.removeMediaAsset);

module.exports = router;
