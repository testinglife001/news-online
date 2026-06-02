const News = require("../models/News");
const Report = require("../models/Report");
const { Content } = require("../models/content.model");
const SEOImage = require("../models/seoImage.model");
const { buildAtomFeed, buildRssFeed } = require("../services/feed.service");
const { submitAllSearchEngines } = require("../services/indexing.service");
const {
  buildImageSitemapXml,
  buildNewsSitemapXml,
  buildRobotsTxt,
  buildSitemapIndexXml,
  buildSitemapXml,
} = require("../services/sitemap.service");

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function cacheDiscoveryResponse(res, contentType) {
  res.set("Cache-Control", "public, max-age=3600");
  res.set("Content-Type", contentType);
  return res;
}

function sendXml(res, xml) {
  return cacheDiscoveryResponse(res, "application/xml; charset=utf-8").send(xml);
}

function sendFeed(res, contentType, xml) {
  return cacheDiscoveryResponse(res, `${contentType}; charset=utf-8`).send(xml);
}

const sitemap = asyncHandler(async (req, res) => {
  const [news, reports, contents] = await Promise.all([
    News.find({ sitemap_include: { $ne: false }, robots_noindex: { $ne: true }, status: "published" }).sort({ updatedAt: -1 }).limit(25000),
    Report.find({ sitemap_include: { $ne: false }, robots_noindex: { $ne: true }, status: "published" }).sort({ updatedAt: -1 }).limit(25000),
    Content.find({
      sitemap_include: { $ne: false },
      includeInSitemap: { $ne: false },
      allowIndexing: { $ne: false },
      robots_noindex: { $ne: true },
      status: "published",
    }).sort({ updatedAt: -1 }).limit(25000),
  ]);
  const siteUrl = process.env.SITE_URL || `${req.protocol}://${req.get("host")}`;
  const items = [
    ...news.map((item) => ({ ...item.toObject(), loc: `${siteUrl.replace(/\/$/, "")}/news/${item.slug}` })),
    ...reports.map((item) => ({ ...item.toObject(), loc: `${siteUrl.replace(/\/$/, "")}/reports/${item.slug}` })),
    ...contents.map((item) => ({
      ...item.toObject(),
      loc: item.canonicalUrl || item.canonical_url || `${siteUrl.replace(/\/$/, "")}/contents/${item.slug}`,
    })),
  ];
  sendXml(res, buildSitemapXml(items));
});

const imageSitemap = asyncHandler(async (req, res) => {
  const [images, news, reports] = await Promise.all([
    SEOImage.find({ include_in_sitemap: true, allow_indexing: true, is_public: true }).sort({ updatedAt: -1 }).limit(30000),
    News.find({ image_sitemap_include: { $ne: false }, status: "published" }).sort({ updatedAt: -1 }).limit(10000),
    Report.find({ image_sitemap_include: { $ne: false }, status: "published" }).sort({ updatedAt: -1 }).limit(10000),
  ]);
  const siteUrl = process.env.SITE_URL || `${req.protocol}://${req.get("host")}`;
  const embedded = [...news.map((item) => ({ type: "news", item })), ...reports.map((item) => ({ type: "reports", item }))]
    .map(({ type, item }) => ({
      loc: `${siteUrl.replace(/\/$/, "")}/${type}/${item.slug}`,
      images: [item.heroImage, ...(item.inlineImages || []), ...(item.multiImages || [])]
        .filter(Boolean)
        .map((image) => ({
          loc: image.cloudinary_secure_url || image.image_url || image.url,
          caption: image.caption || item.summary,
          title: image.title || item.title,
          license: image.license_url || image.license,
          geo_location: image.geo_location || [image.city || item.city, image.country || item.country].filter(Boolean).join(", "),
        }))
        .filter((image) => image.loc),
    }))
    .filter((entry) => entry.images.length);
  const standalone = images.map((image) => ({
    loc: image.landing_page_url || image.canonical_url || image.image_sitemap_url || image.image_url || image.cloudinary_secure_url,
    images: [{
      loc: image.cloudinary_secure_url || image.image_url,
      caption: image.caption,
      title: image.title || image.headline,
      license: image.license_url || image.license_name,
      geo_location: [image.locality, image.city, image.country].filter(Boolean).join(", "),
    }],
  })).filter((entry) => entry.loc && entry.images[0].loc);
  sendXml(res, buildImageSitemapXml([...embedded, ...standalone]));
});

const newsSitemap = asyncHandler(async (req, res) => {
  const siteUrl = process.env.SITE_URL || `${req.protocol}://${req.get("host")}`;
  const items = await News.find({
    news_sitemap_include: { $ne: false },
    status: "published",
    $or: [
      { published_at: { $gte: new Date(Date.now() - 48 * 60 * 60 * 1000) } },
      { publishedAt: { $gte: new Date(Date.now() - 48 * 60 * 60 * 1000) } },
    ],
  }).sort({ published_at: -1, publishedAt: -1 });
  sendXml(res, buildNewsSitemapXml(items.map((item) => ({
    loc: `${siteUrl.replace(/\/$/, "")}/news/${item.slug}`,
    news: {
      publication_name: item.publisher || process.env.SITE_NAME || "News Online",
      language: item.language || "en",
      publication_date: item.published_at || item.publishedAt || item.createdAt,
      title: item.title,
      keywords: [...(item.meta_keywords || []), ...(item.topics || [])].join(", "),
    },
  })))); 
});

const contentSitemap = asyncHandler(async (req, res) => {
  const siteUrl = (process.env.SITE_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
  const items = await Content.find({
    sitemap_include: { $ne: false },
    includeInSitemap: { $ne: false },
    allowIndexing: { $ne: false },
    robots_noindex: { $ne: true },
    status: "published",
  }).sort({ updatedAt: -1 }).limit(50000);

  sendXml(res, buildSitemapXml(items.map((item) => ({
    loc: item.canonicalUrl || item.canonical_url || `${siteUrl}/contents/${item.slug}`,
    lastmod: item.updatedAt || item.published_at || item.createdAt,
    change_frequency: item.change_frequency || "daily",
    priority: item.priority || 0.7,
  }))));
});

const sitemapIndex = asyncHandler(async (req, res) => {
  const siteUrl = (process.env.SITE_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
  sendXml(res,
    buildSitemapIndexXml([
      { loc: `${siteUrl}/sitemap.xml` },
      { loc: `${siteUrl}/image-sitemap.xml` },
      { loc: `${siteUrl}/news-sitemap.xml` },
      { loc: `${siteUrl}/content-sitemap.xml` },
    ]),
  );
});

const rssFeed = asyncHandler(async (req, res) => {
  const siteUrl = process.env.SITE_URL || `${req.protocol}://${req.get("host")}`;
  const [news, reports, contents] = await Promise.all([
    News.find({ status: "published", robots_noindex: { $ne: true } }).sort({ publishedAt: -1 }).limit(25),
    Report.find({ status: "published", robots_noindex: { $ne: true } }).sort({ publishedAt: -1 }).limit(25),
    Content.find({ status: "published", robots_noindex: { $ne: true }, allowIndexing: { $ne: false } }).sort({ published_at: -1, publishedAt: -1 }).limit(25),
  ]);
  const items = [
    ...news.map((item) => ({ ...item.toObject(), canonical_url: `${siteUrl.replace(/\/$/, "")}/news/${item.slug}` })),
    ...reports.map((item) => ({ ...item.toObject(), canonical_url: `${siteUrl.replace(/\/$/, "")}/reports/${item.slug}` })),
    ...contents.map((item) => ({
      ...item.toObject(),
      canonical_url: item.canonicalUrl || item.canonical_url || `${siteUrl.replace(/\/$/, "")}/contents/${item.slug}`,
    })),
  ].sort((a, b) => new Date(b.published_at || b.publishedAt || b.createdAt) - new Date(a.published_at || a.publishedAt || a.createdAt)).slice(0, 50);
  sendFeed(res, "application/rss+xml", buildRssFeed(items, { url: process.env.SITE_URL }));
});

const atomFeed = asyncHandler(async (req, res) => {
  const siteUrl = process.env.SITE_URL || `${req.protocol}://${req.get("host")}`;
  const [news, reports, contents] = await Promise.all([
    News.find({ status: "published", robots_noindex: { $ne: true } }).sort({ publishedAt: -1 }).limit(25),
    Report.find({ status: "published", robots_noindex: { $ne: true } }).sort({ publishedAt: -1 }).limit(25),
    Content.find({ status: "published", robots_noindex: { $ne: true }, allowIndexing: { $ne: false } }).sort({ published_at: -1, publishedAt: -1 }).limit(25),
  ]);
  const items = [
    ...news.map((item) => ({ ...item.toObject(), canonical_url: `${siteUrl.replace(/\/$/, "")}/news/${item.slug}` })),
    ...reports.map((item) => ({ ...item.toObject(), canonical_url: `${siteUrl.replace(/\/$/, "")}/reports/${item.slug}` })),
    ...contents.map((item) => ({
      ...item.toObject(),
      canonical_url: item.canonicalUrl || item.canonical_url || `${siteUrl.replace(/\/$/, "")}/contents/${item.slug}`,
    })),
  ].sort((a, b) => new Date(b.published_at || b.publishedAt || b.createdAt) - new Date(a.published_at || a.publishedAt || a.createdAt)).slice(0, 50);
  sendFeed(res, "application/atom+xml", buildAtomFeed(items, { url: process.env.SITE_URL }));
});

const robots = asyncHandler(async (req, res) => {
  const siteUrl = process.env.SITE_URL || `${req.protocol}://${req.get("host")}`;
  cacheDiscoveryResponse(res, "text/plain; charset=utf-8")
    .send(buildRobotsTxt({
      siteUrl,
      sitemapUrls: ["/sitemap-index.xml", "/sitemap.xml", "/image-sitemap.xml", "/news-sitemap.xml", "/content-sitemap.xml"],
      disallow: ["/admin"],
    }));
});

const submitUrls = asyncHandler(async (req, res) => {
  const urls = Array.isArray(req.body?.urls) ? req.body.urls : [req.body?.url].filter(Boolean);
  if (!urls.length) return res.status(400).json({ message: "urls or url is required" });
  const result = await submitAllSearchEngines(urls);
  return res.json(result);
});

module.exports = {
  atomFeed,
  contentSitemap,
  imageSitemap,
  newsSitemap,
  robots,
  rssFeed,
  sitemap,
  sitemapIndex,
  submitUrls,
};
