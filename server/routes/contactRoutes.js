const router = require("express").Router();
const { submit } = require("../controllers/contactController");
const { publicLimiter } = require("../middlewares/rateLimiter");

router.post("/contact", publicLimiter, submit);

module.exports = router;
