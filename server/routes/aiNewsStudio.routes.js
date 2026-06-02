const express = require("express");
const { auth, authorOnly } = require("../middlewares/authMiddleware");
const controller = require("../controllers/aiNewsStudio.controller");

const router = express.Router();

router.get("/status", controller.status);
router.get("/providers", controller.providers);
router.get("/presenters", controller.listPresenters);
router.post("/presenters", auth, authorOnly, controller.createPresenter);
router.post("/presenters/default", auth, authorOnly, controller.seedDefaultPresenter);
router.post("/presenters/influencer-default", auth, authorOnly, controller.seedInfluencerPresenter);
router.get("/projects", controller.listProjects);
router.post("/projects/generate", auth, authorOnly, controller.generateProject);
router.patch("/projects/:id", auth, authorOnly, controller.updateProject);
router.post("/projects/:id/queue-render", auth, authorOnly, controller.queueProjectRender);

module.exports = router;
