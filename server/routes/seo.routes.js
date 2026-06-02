const express = require("express");
const controller = require("../controllers/discovery.controller");
const seoHealth = require("../controllers/seoHealth.controller");
const { auth, adminOnly } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/health", seoHealth.health);
router.get("/health/history", auth, adminOnly, seoHealth.history);
router.post("/health/run", auth, adminOnly, seoHealth.run);
router.get("/robots.txt", controller.robots);
router.get("/sitemap-index.xml", controller.sitemapIndex);
router.get("/sitemap.xml", controller.sitemap);
router.get("/image-sitemap.xml", controller.imageSitemap);
router.get("/news-sitemap.xml", controller.newsSitemap);
router.get("/content-sitemap.xml", controller.contentSitemap);
router.get("/rss.xml", controller.rssFeed);
router.get("/atom.xml", controller.atomFeed);

module.exports = router;
