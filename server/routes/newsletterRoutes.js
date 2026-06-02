const router = require("express").Router();
const c = require("../controllers/newsletterController");
const { auth, adminOnly } = require("../middlewares/authMiddleware");
const { commentLimiter } = require("../middlewares/rateLimiter");

router.post("/subscribe", commentLimiter, c.subscribe);
router.post("/unsubscribe", c.unsubscribe);
router.get("/confirm", c.confirm);
router.get("/", auth, adminOnly, c.list);
router.get("/stats", auth, adminOnly, c.stats);
router.delete("/:id", auth, adminOnly, c.remove);

module.exports = router;
