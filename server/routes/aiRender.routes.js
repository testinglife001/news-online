const express = require("express");
const { auth, authorOnly } = require("../middlewares/authMiddleware");
const controller = require("../controllers/aiRender.controller");

const router = express.Router();

router.get("/media-delivery", controller.mediaDeliveryStatus);
router.get("/jobs", controller.listJobs);
router.get("/jobs/:id", controller.getJob);
router.post("/jobs", auth, authorOnly, controller.queueJob);
router.post("/jobs/:id/run", auth, authorOnly, controller.runJob);

module.exports = router;
