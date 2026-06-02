const {
  buildAtomFeedXml,
  buildContentSitemapXml,
  buildImageSitemapXml,
  buildNewsSitemapXml,
  buildRobotsTxt,
  buildRssFeedXml,
  buildSitemapXml,
} = require("./sitemap.service");

class SitemapGeneratorService {
  async generateXMLSitemap(articles = []) {
    console.log("[SITEMAP_GENERATOR][generateXMLSitemap]", articles.length);
    return buildSitemapXml(articles);
  }

  async generateImageSitemap(images = []) {
    console.log("[SITEMAP_GENERATOR][generateImageSitemap]", images.length);
    return buildImageSitemapXml(images);
  }

  async generateNewsSitemap(articles = []) {
    console.log("[SITEMAP_GENERATOR][generateNewsSitemap]", articles.length);
    return buildNewsSitemapXml(articles);
  }

  async generateRobotsTxt(settings = {}) {
    console.log("[SITEMAP_GENERATOR][generateRobotsTxt]", settings.siteUrl || settings.site_url || "");
    const siteUrl = settings.siteUrl || settings.site_url || process.env.SITE_URL || process.env.BASE_URL || "";
    return buildRobotsTxt({
      siteUrl,
      sitemapUrls: ["/sitemap.xml", "/image-sitemap.xml", "/news-sitemap.xml"],
      disallow: ["/admin/"],
    });
  }

  async generateRSSFeed(items = [], settings = {}) {
    console.log("[SITEMAP_GENERATOR][generateRSSFeed]", items.length);
    return buildRssFeedXml(items, settings);
  }

  async generateAtomFeed(items = [], settings = {}) {
    console.log("[SITEMAP_GENERATOR][generateAtomFeed]", items.length);
    return buildAtomFeedXml(items, settings);
  }

  async generateContentSitemap(items = []) {
    console.log("[SITEMAP_GENERATOR][generateContentSitemap]", items.length);
    return buildContentSitemapXml(items);
  }
}

module.exports = SitemapGeneratorService;
module.exports.SitemapGeneratorService = SitemapGeneratorService;
module.exports.sitemapGeneratorService = new SitemapGeneratorService();
