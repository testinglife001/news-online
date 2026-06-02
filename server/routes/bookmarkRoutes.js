const router = require("express").Router();
const c = require("../controllers/bookmarkController");
const { auth } = require("../middlewares/authMiddleware");

router.get("/", auth, c.list);
router.post("/toggle", auth, c.toggle);
router.get("/check/:slug", auth, c.check);

module.exports = router;
