#!/usr/bin/env node
require("dotenv").config({ path: require("path").join(__dirname, "..", "server", ".env") });

const fs = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");
const dbConnect = require("../server/config/dbConnect");
const News = require("../server/models/News");
const Report = require("../server/models/Report");
const SEOImage = require("../server/models/seoImage.model");
const {
  buildAtomFeed,
  buildImageSitemapXml,
  buildNewsSitemapXml,
  buildRobotsTxt,
  buildRssFeed,
  buildSitemapIndex,
  buildSitemapXml,
} = require("../server/services/sitemap.service");

function contentUrl(siteUrl, type, item) {
  return `${siteUrl.replace(/\/$/, "")}/${type}/${item.slug}`;
}

function imageEntry(image) {
  return {
    loc: image.cloudinary_secure_url || image.image_url || image.url,
    caption: image.caption,
    title: image.title || image.headline || image.alt_text || image.alt,
    license: image.license_url || image.license,
    geo_location: image.geo_location || [image.locality, image.city, image.country].filter(Boolean).join(", "),
    city: image.city,
    country: image.country,
  };
}

function embeddedImages(item) {
  if (item.image_sitemap_include === false) return [];
  return [item.heroImage, ...(item.inlineImages || []), ...(item.multiImages || [])]
    .filter(Boolean)
    .map((image) => imageEntry({ ...image, title: image.title || item.title, city: image.city || item.city, country: image.country || item.country }))
    .filter((image) => image.loc);
}

async function main() {
  await dbConnect();
  const siteUrl = process.env.SITE_URL || "https://example.com";
  const publicDir = path.resolve(process.env.SITEMAP_OUTPUT_DIR || path.join(__dirname, "..", "server", "public"));
  await fs.mkdir(publicDir, { recursive: true });

  const [news, reports, images] = await Promise.all([
    News.find({ sitemap_include: { $ne: false }, status: "published" }).sort({ publishedAt: -1, published_at: -1 }).limit(1000),
    Report.find({ sitemap_include: { $ne: false }, status: "published" }).sort({ publishedAt: -1, published_at: -1 }).limit(1000),
    SEOImage.find({ is_public: true, allow_indexing: true, include_in_sitemap: true }).sort({ featured: -1, createdAt: -1 }).limit(5000),
  ]);

  const sitemapUrls = [
    ...news.map((item) => ({
      loc: contentUrl(siteUrl, "news", item),
      lastmod: item.updatedAt || item.published_at || item.publishedAt,
      changefreq: item.change_frequency || "daily",
      priority: item.priority || 0.8,
      images: embeddedImages(item),
    })),
    ...reports.map((item) => ({
      loc: contentUrl(siteUrl, "reports", item),
      lastmod: item.updatedAt || item.published_at || item.publishedAt,
      changefreq: item.change_frequency || "daily",
      priority: item.priority || 0.7,
      images: embeddedImages(item),
    })),
  ];

  const imageSitemapUrls = images.map((image) => ({
    loc: image.landing_page_url || image.canonical_url || image.image_sitemap_url || image.image_url,
    lastmod: image.updatedAt || image.createdAt,
    changefreq: "weekly",
    priority: image.featured ? 0.8 : 0.6,
    images: [imageEntry(image)],
  }));

  const newsSitemapUrls = news
    .filter((item) => item.news_sitemap_include !== false)
    .map((item) => ({
      loc: contentUrl(siteUrl, "news", item),
      lastmod: item.updatedAt || item.published_at || item.publishedAt,
      news: {
        publication_name: process.env.SITE_NAME || "News Online",
        language: item.language || "en",
        publication_date: item.published_at || item.publishedAt || item.createdAt,
        title: item.title,
        keywords: [...(item.meta_keywords || []), ...(item.topics || [])].join(", "),
      },
    }));

  await fs.writeFile(path.join(publicDir, "sitemap.xml"), buildSitemapXml(sitemapUrls));
  await fs.writeFile(path.join(publicDir, "image-sitemap.xml"), buildImageSitemapXml(imageSitemapUrls));
  await fs.writeFile(path.join(publicDir, "news-sitemap.xml"), buildNewsSitemapXml(newsSitemapUrls));
  await fs.writeFile(
    path.join(publicDir, "sitemap-index.xml"),
    buildSitemapIndex(["/sitemap.xml", "/image-sitemap.xml", "/news-sitemap.xml"].map((loc) => ({ loc: `${siteUrl.replace(/\/$/, "")}${loc}`, lastmod: new Date() })))
  );
  await fs.writeFile(
    path.join(publicDir, "robots.txt"),
    buildRobotsTxt({ siteUrl, sitemapUrls: ["/sitemap-index.xml", "/sitemap.xml", "/image-sitemap.xml", "/news-sitemap.xml"], disallow: ["/admin"] })
  );
  const feedItems = [...news, ...reports].slice(0, 100).map((item) => ({
    title: item.title,
    url: contentUrl(siteUrl, item.constructor.modelName === "Report" ? "reports" : "news", item),
    published_at: item.published_at || item.publishedAt || item.createdAt,
    updatedAt: item.updatedAt,
    summary: item.summary,
  }));

  await fs.writeFile(
    path.join(publicDir, "rss.xml"),
    buildRssFeed({
      title: process.env.SITE_NAME || "News Online",
      siteUrl,
      description: process.env.SITE_DESCRIPTION || "Latest news, reports, and articles",
      items: feedItems,
    })
  );
  await fs.writeFile(path.join(publicDir, "atom.xml"), buildAtomFeed({ title: process.env.SITE_NAME || "News Online", siteUrl, items: feedItems }));

  console.log(`Generated sitemap files in ${publicDir}`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
