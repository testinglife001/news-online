// 📁 routes/homeRoutes.js
const router = require("express").Router();
const h = require("../controllers/homeController");

router.get("/feed", h.getHomeFeed);
router.get("/breaking", h.getBreaking);
router.get("/live", h.getLive);
router.get("/hero", h.getHero);
router.get("/top", h.getTopStories);
router.get("/section/:category", h.getSection);

module.exports = router;
