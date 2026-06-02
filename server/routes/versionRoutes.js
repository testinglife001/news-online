const router = require("express").Router();
const c = require("../controllers/versionController");
const { auth, adminOnly } = require("../middlewares/authMiddleware");
const { validateObjectIdParam } = require("../middlewares/objectId");

router.get("/", auth, c.getVersions);
router.post("/:versionId/rollback", auth, adminOnly, validateObjectIdParam("versionId"), c.rollbackGlobal);

module.exports = router;
