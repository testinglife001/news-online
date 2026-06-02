const express = require("express");
const controller = require("../controllers/sitemap.controller");

const router = express.Router();

router.get("/sitemap.xml", controller.sitemap);
router.get("/image-sitemap.xml", controller.imageSitemap);
router.get("/news-sitemap.xml", controller.newsSitemap);
router.get("/robots.txt", controller.robots);
router.get("/rss.xml", controller.rssFeed);
router.get("/atom.xml", controller.atomFeed);

module.exports = router;
