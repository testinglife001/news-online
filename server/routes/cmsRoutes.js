const router = require("express").Router();
const nav = require("../controllers/cmsNavigationController");
const home = require("../controllers/cmsHomeController");
const audit = require("../controllers/cmsAuditController");
const { auth, adminOnly } = require("../middlewares/authMiddleware");
const { validateObjectIdParam } = require("../middlewares/objectId");

// Public CMS fetch APIs used by the public site.
router.get("/navigation/public", nav.getPublicNavigation);
router.get("/home/public", home.getPublicHomeConfig);

// Navigation CMS admin APIs.
router.get("/audit", auth, adminOnly, audit.getAuditLogs);
router.get("/audit/:configId", auth, adminOnly, validateObjectIdParam("configId"), audit.getAuditLogsByConfig);

router.get("/navigation/admin", auth, adminOnly, nav.getAdminNavigationConfigs);
router.post("/navigation", auth, adminOnly, nav.createNavigationDraft);
router.get("/navigation/:id", auth, adminOnly, validateObjectIdParam("id"), nav.getNavigationConfig);
router.put("/navigation/:id", auth, adminOnly, validateObjectIdParam("id"), nav.updateNavigationDraft);
router.get("/navigation/:id/preview", auth, adminOnly, validateObjectIdParam("id"), nav.getNavigationPreview);
router.patch("/navigation/:id/publish", auth, adminOnly, validateObjectIdParam("id"), nav.publishNavigationConfig);
router.post("/navigation/:id/restore", auth, adminOnly, validateObjectIdParam("id"), nav.restoreNavigationConfig);

// Home CMS admin APIs.
router.get("/home/admin", auth, adminOnly, home.getAdminHomeConfigs);
router.post("/home", auth, adminOnly, home.createHomeDraft);
router.get("/home/:id", auth, adminOnly, validateObjectIdParam("id"), home.getHomeConfig);
router.put("/home/:id", auth, adminOnly, validateObjectIdParam("id"), home.updateHomeDraft);
router.get("/home/:id/preview", auth, adminOnly, validateObjectIdParam("id"), home.getHomePreview);
router.patch("/home/:id/publish", auth, adminOnly, validateObjectIdParam("id"), home.publishHomeConfig);
router.post("/home/:id/restore", auth, adminOnly, validateObjectIdParam("id"), home.restoreHomeConfig);

module.exports = router;
