const express = require("express");
const router = express.Router();
const ingestionController = require("../controllers/ingestionController");
const { auth, authorOnly } = require("../middlewares/authMiddleware");

router.get("/status", ingestionController.status);
router.get("/sources", ingestionController.listSources);
router.post("/sources", auth, authorOnly, ingestionController.createSource);
router.patch("/sources/:sourceId", auth, authorOnly, ingestionController.updateSource);
router.get("/stories", ingestionController.listStories);
router.post("/run", auth, authorOnly, ingestionController.runAll);
router.post("/:sourceId/run", auth, authorOnly, ingestionController.runIngestion);
router.patch("/stories/:storyId/status", auth, authorOnly, ingestionController.updateStoryStatus);
router.post("/stories/:storyId/generate-package", auth, authorOnly, ingestionController.generateStoryPackage);

module.exports = router;
