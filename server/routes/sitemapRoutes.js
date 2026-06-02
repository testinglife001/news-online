const router = require("express").Router();
const { auth, adminOnly } = require("../middlewares/authMiddleware");
const controller = require("../controllers/sitemapController");

router.post("/regenerate", auth, adminOnly, controller.regenerate);
router.get("/status", auth, adminOnly, controller.status);

module.exports = router;
