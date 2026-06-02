const router = require("express").Router();
const { auth, adminOnly } = require("../middlewares/authMiddleware");
const controller = require("../controllers/siteSettingController");

router.get("/", auth, adminOnly, controller.get);
router.put("/", auth, adminOnly, controller.update);

module.exports = router;
