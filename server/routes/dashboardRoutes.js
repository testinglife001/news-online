const router = require("express").Router();
const c = require("../controllers/dashboardController");
const { auth } = require("../middlewares/authMiddleware");

router.get("/stats", auth, c.stats);

module.exports = router;
