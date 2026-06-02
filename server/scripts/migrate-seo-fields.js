#!/usr/bin/env node

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const fs = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");
const News = require("../models/News");
const Report = require("../models/Report");
const Article = require("../models/article.model");
const { mergeLegacySeo } = require("../utils/seoPayload");

function parseArgs(argv = process.argv.slice(2)) {
  return {
    dryRun: argv.includes("--dry-run") || !argv.includes("--apply"),
    apply: argv.includes("--apply"),
    skipBackup: argv.includes("--skip-backup"),
    backupDir: argv.includes("--backup-dir") ? argv[argv.indexOf("--backup-dir") + 1] : process.env.MIGRATION_BACKUP_DIR,
  };
}

function unique(values = []) {
  return [...new Set(values.flat().filter(Boolean).map((value) => String(value).trim()).filter(Boolean))];
}

function isMissing(value) {
  return value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);
}

function setIfMissing(patch, doc, key, value) {
  if (!isMissing(value) && isMissing(doc[key])) patch[key] = value;
}

function firstPresent(...values) {
  return values.find((value) => !isMissing(value));
}

function contentCanonical(doc = {}, type = "contents", siteUrl = process.env.SITE_URL) {
  if (doc.canonicalUrl || doc.canonical_url || doc.seo?.canonicalUrl) return doc.canonicalUrl || doc.canonical_url || doc.seo.canonicalUrl;
  if (!siteUrl || !doc.slug) return undefined;
  return `${siteUrl.replace(/\/$/, "")}/${type}/${doc.slug}`;
}

function normalizedPatch(doc = {}, schemaType = "Article", options = {}) {
  const legacy = mergeLegacySeo(doc);
  const contentType = options.contentType || (schemaType === "NewsArticle" ? "news" : schemaType === "Report" ? "reports" : "contents");
  const generated = {
    seoTitle: firstPresent(doc.seoTitle, legacy.seoTitle, doc.seo_title, doc.meta_title, doc.title),
    metaDescription: firstPresent(doc.metaDescription, legacy.metaDescription, doc.meta_description, doc.summary, doc.excerpt),
    metaKeywords: unique([doc.metaKeywords || [], legacy.metaKeywords || [], doc.meta_keywords || [], doc.seo?.keywords || [], doc.tags || []]),
    focusKeyword: firstPresent(doc.focusKeyword, legacy.focusKeyword, doc.focus_keyword, doc.seo?.focusKeyword, doc.tags?.[0], doc.topics?.[0]),
    semanticKeywords: unique([doc.semanticKeywords || [], doc.semantic_keywords || [], doc.topics || [], doc.seo?.targetKeywords || []]),
    entityKeywords: unique([doc.entityKeywords || [], doc.entity_keywords || []]),
    searchIntent: firstPresent(doc.searchIntent, doc.search_intent, "informational"),
    canonicalUrl: contentCanonical({ ...doc, ...legacy }, contentType, options.siteUrl),
    ogTitle: firstPresent(doc.ogTitle, doc.og_title, doc.title),
    ogDescription: firstPresent(doc.ogDescription, doc.og_description, doc.metaDescription, doc.meta_description, doc.summary),
    ogImage: firstPresent(doc.ogImage, legacy.ogImage, doc.og_image, doc.heroImage?.cloudinary_secure_url, doc.heroImage?.image_url, doc.heroImage?.url),
    twitterTitle: firstPresent(doc.twitterTitle, doc.twitter_title, doc.title),
    twitterDescription: firstPresent(doc.twitterDescription, doc.twitter_description, doc.metaDescription, doc.meta_description, doc.summary),
    allowIndexing: firstPresent(doc.allowIndexing, doc.robots_index, doc.robots_noindex === undefined ? undefined : !doc.robots_noindex, true),
    includeInSitemap: firstPresent(doc.includeInSitemap, doc.sitemap_include, true),
    isIndexed: firstPresent(doc.isIndexed, doc.status === "published"),
    schemaType: firstPresent(doc.schemaType, legacy.schemaType, doc.schema_type, schemaType),
    schemaJson: firstPresent(doc.schemaJson, doc.schema_json),
    internalLinks: firstPresent(doc.internalLinks, doc.internal_links),
    externalLinks: firstPresent(doc.externalLinks, doc.external_links),
  };

  const patch = {};
  for (const [key, value] of Object.entries(generated)) setIfMissing(patch, doc, key, value);

  const legacyPairs = {
    seo_title: generated.seoTitle,
    meta_title: generated.seoTitle,
    meta_description: generated.metaDescription,
    meta_keywords: generated.metaKeywords,
    focus_keyword: generated.focusKeyword,
    semantic_keywords: generated.semanticKeywords,
    entity_keywords: generated.entityKeywords,
    search_intent: generated.searchIntent,
    canonical_url: generated.canonicalUrl,
    og_title: generated.ogTitle,
    og_description: generated.ogDescription,
    og_image: generated.ogImage,
    twitter_title: generated.twitterTitle,
    twitter_description: generated.twitterDescription,
    robots_index: generated.allowIndexing,
    robots_noindex: generated.allowIndexing === undefined ? undefined : !generated.allowIndexing,
    sitemap_include: generated.includeInSitemap,
    schema_type: generated.schemaType,
    schema_json: generated.schemaJson,
    internal_links: generated.internalLinks,
    external_links: generated.externalLinks,
  };

  for (const [key, value] of Object.entries(legacyPairs)) setIfMissing(patch, doc, key, value);
  Object.keys(patch).forEach((key) => patch[key] === undefined && delete patch[key]);
  return patch;
}

async function backupCollections(models = [], backupDir) {
  const targetDir = backupDir || path.join(__dirname, "..", "backups", `seo-migration-${new Date().toISOString().replace(/[:.]/g, "-")}`);
  await fs.mkdir(targetDir, { recursive: true });

  const results = [];
  for (const Model of models) {
    const docs = await Model.find({}).lean();
    const filePath = path.join(targetDir, `${Model.collection.name}.json`);
    await fs.writeFile(filePath, JSON.stringify(docs, null, 2));
    results.push({ model: Model.modelName, collection: Model.collection.name, count: docs.length, filePath });
  }
  return { backupDir: targetDir, results };
}

async function migrateModel(Model, schemaType, options = {}) {
  const docs = await Model.find({}).lean();
  let changed = 0;
  const samples = [];
  for (const doc of docs) {
    const patch = normalizedPatch(doc, schemaType, options);
    if (Object.keys(patch).length) {
      changed += 1;
      if (samples.length < 5) samples.push({ id: String(doc._id), patch });
      if (!options.dryRun) await Model.updateOne({ _id: doc._id }, { $set: patch });
    }
  }
  return { model: Model.modelName, scanned: docs.length, changed, dryRun: options.dryRun, samples };
}

async function runMigration(options = parseArgs()) {
  const models = [
    { Model: News, schemaType: "NewsArticle", contentType: "news" },
    { Model: Report, schemaType: "Report", contentType: "reports" },
    { Model: Article, schemaType: "Article", contentType: "contents" },
  ];

  const backup = options.skipBackup ? null : await backupCollections(models.map((item) => item.Model), options.backupDir);
  const results = [];
  for (const item of models) {
    results.push(await migrateModel(item.Model, item.schemaType, { ...options, contentType: item.contentType }));
  }
  return { ok: true, dryRun: options.dryRun, backup, results };
}

async function main() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGO_URI or MONGODB_URI is required");
  await mongoose.connect(uri);
  console.log(JSON.stringify(await runMigration(parseArgs()), null, 2));
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error(error.stack || error.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect().catch(() => undefined);
    });
}

module.exports = {
  backupCollections,
  contentCanonical,
  isMissing,
  normalizedPatch,
  parseArgs,
  runMigration,
};
