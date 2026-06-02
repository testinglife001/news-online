const express = require("express");
const controller = require("../controllers/discovery.controller");

const router = express.Router();

router.get("/robots.txt", controller.robots);
router.get("/sitemap-index.xml", controller.sitemapIndex);
router.get("/sitemap.xml", controller.sitemap);
router.get("/image-sitemap.xml", controller.imageSitemap);
router.get("/news-sitemap.xml", controller.newsSitemap);
router.get("/content-sitemap.xml", controller.contentSitemap);
router.get("/rss.xml", controller.rssFeed);
router.get("/atom.xml", controller.atomFeed);
router.post("/api/indexnow", controller.submitUrls);
router.post("/api/indexnow/submit", controller.submitUrls);

module.exports = router;
