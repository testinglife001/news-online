// 📁 routes/reportRoutes.js
// 📁 routes/reportRoutes.js
const router = require("express").Router();
const r = require("../controllers/reportController");
const { auth, authorOnly, adminOnly } = require("../middlewares/authMiddleware");
const { validateObjectIdParam } = require("../middlewares/objectId");

// Public
router.get("/approved", r.getApproved); // anyone can see approved reports

// Authenticated
router.get("/", auth, r.getAllReports); // admin sees all, author sees own
router.get("/stats", auth, r.getStats);
router.get("/preview/:id", auth, validateObjectIdParam("id"), r.previewSingle);
router.get("/:id/versions", auth, validateObjectIdParam("id"), r.getVersionHistory);
router.get("/:slug", r.single);

// Authenticated actions
router.post("/", auth, authorOnly, r.create);
router.put("/:id", auth, authorOnly, validateObjectIdParam("id"), r.update);
router.post("/:id/rollback/:versionId", auth, authorOnly, validateObjectIdParam("id"), validateObjectIdParam("versionId"), r.rollbackToVersion);
router.post("/:id/live", auth, authorOnly, validateObjectIdParam("id"), r.addLive);

// Admin-only actions
router.patch("/:id/approve", auth, adminOnly, validateObjectIdParam("id"), r.approve);
router.patch("/:id/status", auth, adminOnly, validateObjectIdParam("id"), r.updateStatus);
router.delete("/:id", auth, adminOnly, validateObjectIdParam("id"), r.remove);

module.exports = router;



/*
const router = require("express").Router();
const report = require("../controllers/reportController");
const auth = require("../middlewares/auth");

router.get("/", report.getApprovedReports);
router.get("/preview/:id", auth.auth, report.previewSingle);

router.post("/", auth.auth, report.createReport);
router.put("/:id", auth.auth, report.updateReport);

router.patch("/:id/approve", auth.auth, report.approveReport);
router.post("/:id/live", auth.auth, report.addLiveUpdate);

router.delete("/:id", auth.auth, report.deleteReport);

module.exports = router;
*/


