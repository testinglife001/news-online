const express = require("express");
const { auth, authorOnly } = require("../middlewares/authMiddleware");
const controller = require("../controllers/socialAutomation.controller");

const router = express.Router();

router.get("/status", controller.status);
router.get("/preflight", auth, authorOnly, controller.preflightStatus);
router.get("/accounts", controller.listAccounts);
router.post("/accounts", auth, authorOnly, controller.upsertAccount);
router.get("/posts", controller.listPosts);
router.post("/drafts", auth, authorOnly, controller.createDraft);
router.post("/render-jobs/:id/video-drafts", auth, authorOnly, controller.createVideoDraftsFromRenderJob);
router.get("/posts/:id/publish-preview", auth, authorOnly, controller.publishPreview);
router.get("/posts/:id/preflight", auth, authorOnly, controller.postPreflight);
router.patch("/posts/:id", auth, authorOnly, controller.updatePost);
router.post("/posts/:id/schedule", auth, authorOnly, controller.schedulePost);
router.get("/jobs", controller.listJobs);
router.post("/jobs/:id/run", auth, authorOnly, controller.runJob);
router.post("/jobs/:id/upload-run", auth, authorOnly, controller.runUploadJob);
router.get("/assets", controller.listAssets);

module.exports = router;
