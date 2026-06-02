#!/usr/bin/env node

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const fs = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");
const News = require("../models/News");
const Report = require("../models/Report");
const { Content } = require("../models/content.model");
const SEOImage = require("../models/seoImage.model");
const {
  buildImageSitemapXml,
  buildNewsSitemapXml,
  buildRobotsTxt,
  buildSitemapIndex,
  buildSitemapXml,
} = require("../services/sitemap.service");

function siteUrl() {
  return (process.env.SITE_URL || process.env.PUBLIC_SITE_URL || "https://example.com").replace(/\/$/, "");
}

function contentUrl(type, item) {
  return `${siteUrl()}/${type}/${item.slug}`;
}

function imageEntry(image = {}, fallback = {}) {
  return {
    loc: image.cloudinary_secure_url || image.image_url || image.url,
    caption: image.caption || fallback.caption,
    title: image.title || image.headline || fallback.title,
    license: image.license_url || image.license,
    geo_location: image.geo_location || [image.locality, image.city || fallback.city, image.country || fallback.country].filter(Boolean).join(", "),
    city: image.city || fallback.city,
    country: image.country || fallback.country,
  };
}

function contentImages(item = {}) {
  if (item.image_sitemap_include === false) return [];
  return [item.heroImage, ...(item.inlineImages || []), ...(item.multiImages || [])]
    .filter(Boolean)
    .map((image) => imageEntry(image, { title: item.title, caption: item.summary, city: item.city, country: item.country }))
    .filter((image) => image.loc);
}

async function main() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGO_URI or MONGODB_URI is required");
  await mongoose.connect(uri);

  const outputDir = process.argv[2] || process.env.SITEMAP_OUTPUT_DIR || path.join(__dirname, "..", "public");
  await fs.mkdir(outputDir, { recursive: true });

  const [news, reports, contents, images] = await Promise.all([
    News.find({ sitemap_include: { $ne: false }, status: "published" }).sort({ publishedAt: -1, published_at: -1 }).limit(50000).lean(),
    Report.find({ sitemap_include: { $ne: false }, status: "published" }).sort({ publishedAt: -1, published_at: -1 }).limit(50000).lean(),
    Content.find({ sitemap_include: { $ne: false }, includeInSitemap: { $ne: false }, allowIndexing: { $ne: false }, robots_noindex: { $ne: true }, status: "published" }).sort({ updatedAt: -1 }).limit(50000).lean(),
    SEOImage.find({ is_public: true, allow_indexing: true, include_in_sitemap: true }).sort({ featured: -1, updatedAt: -1 }).limit(50000).lean(),
  ]);

  const sitemapItems = [
    ...news.map((item) => ({
      loc: contentUrl("news", item),
      lastmod: item.updatedAt || item.published_at || item.publishedAt,
      change_frequency: item.change_frequency || "daily",
      priority: item.priority || 0.8,
    })),
    ...reports.map((item) => ({
      loc: contentUrl("reports", item),
      lastmod: item.updatedAt || item.published_at || item.publishedAt,
      change_frequency: item.change_frequency || "daily",
      priority: item.priority || 0.7,
    })),
  ];

  const imageSitemapItems = [
    ...news.map((item) => ({ loc: contentUrl("news", item), images: contentImages(item) })).filter((item) => item.images.length),
    ...reports.map((item) => ({ loc: contentUrl("reports", item), images: contentImages(item) })).filter((item) => item.images.length),
    ...images.map((image) => ({
      loc: image.landing_page_url || image.canonical_url || image.image_sitemap_url || image.image_url || image.cloudinary_secure_url,
      images: [imageEntry(image)].filter((entry) => entry.loc),
    })).filter((item) => item.loc && item.images.length),
  ];

  const newsSitemapItems = news
    .filter((item) => item.news_sitemap_include !== false)
    .map((item) => ({
      loc: contentUrl("news", item),
      news: {
        publication_name: item.publisher || process.env.SITE_NAME || "News Online",
        language: item.language || "en",
        publication_date: item.published_at || item.publishedAt || item.createdAt,
        title: item.title,
        keywords: [...(item.meta_keywords || []), ...(item.topics || [])].filter(Boolean).join(", "),
      },
    }));

  const contentSitemapItems = contents.map((item) => ({
    loc: item.canonicalUrl || item.canonical_url || contentUrl("contents", item),
    lastmod: item.updatedAt || item.published_at || item.createdAt,
    change_frequency: item.change_frequency || "daily",
    priority: item.priority || 0.7,
  }));

  await fs.writeFile(path.join(outputDir, "sitemap.xml"), buildSitemapXml(sitemapItems));
  await fs.writeFile(path.join(outputDir, "image-sitemap.xml"), buildImageSitemapXml(imageSitemapItems));
  await fs.writeFile(path.join(outputDir, "news-sitemap.xml"), buildNewsSitemapXml(newsSitemapItems));
  await fs.writeFile(path.join(outputDir, "content-sitemap.xml"), buildSitemapXml(contentSitemapItems));
  await fs.writeFile(
    path.join(outputDir, "sitemap-index.xml"),
    buildSitemapIndex([
      { loc: "/sitemap.xml", lastmod: new Date() },
      { loc: "/image-sitemap.xml", lastmod: new Date() },
      { loc: "/news-sitemap.xml", lastmod: new Date() },
      { loc: "/content-sitemap.xml", lastmod: new Date() },
    ], siteUrl())
  );
  await fs.writeFile(
    path.join(outputDir, "robots.txt"),
    buildRobotsTxt({ siteUrl: siteUrl(), sitemapUrls: ["/sitemap-index.xml", "/sitemap.xml", "/image-sitemap.xml", "/news-sitemap.xml", "/content-sitemap.xml"], disallow: ["/admin"] })
  );

  console.log(JSON.stringify({ ok: true, outputDir, sitemap: sitemapItems.length, images: imageSitemapItems.length, news: newsSitemapItems.length, content: contentSitemapItems.length }, null, 2));
}

main()
  .catch((error) => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => undefined);
  });
