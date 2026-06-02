const router = require("express").Router();
const c = require("../controllers/commentController");
const { auth, adminOnly } = require("../middlewares/authMiddleware");
const { commentLimiter } = require("../middlewares/rateLimiter");

router.post("/", commentLimiter, c.create);
router.get("/article/:articleSlug", c.getByArticle);
router.get("/", auth, adminOnly, c.getAll);
router.patch("/:id/approve", auth, adminOnly, c.approve);
router.patch("/:id/reject", auth, adminOnly, c.reject);
router.delete("/:id", auth, adminOnly, c.remove);

module.exports = router;
