#!/usr/bin/env node

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const fs = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");
const News = require("../models/News");
const Report = require("../models/Report");
const SEOImage = require("../models/seoImage.model");
const { normalizeSeoImageInput } = require("../services/cloudinary.service");
const { generateImageSeoFields } = require("../services/imageSeo.service");

function parseArgs(argv = process.argv.slice(2)) {
  return {
    dryRun: argv.includes("--dry-run") || !argv.includes("--apply"),
    skipBackup: argv.includes("--skip-backup"),
    backupDir: argv.includes("--backup-dir") ? argv[argv.indexOf("--backup-dir") + 1] : process.env.MIGRATION_BACKUP_DIR,
  };
}

function isMissing(value) {
  return value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);
}

function setIfMissing(patch, doc, key, value) {
  if (!isMissing(value) && isMissing(doc[key])) patch[key] = value;
}

function imagePatch(image = {}) {
  const normalized = normalizeSeoImageInput(image);
  const generated = generateImageSeoFields(normalized);
  const patch = {};

  for (const [key, value] of Object.entries({ ...normalized, ...generated })) {
    if (["altText", "seoFilename"].includes(key)) continue;
    setIfMissing(patch, image, key, value);
  }

  Object.keys(patch).forEach((key) => patch[key] === undefined && delete patch[key]);
  return patch;
}

function normalizeEmbeddedImages(doc = {}) {
  const patch = {};
  const heroPatch = doc.heroImage ? imagePatch(doc.heroImage) : {};
  if (Object.keys(heroPatch).length) patch.heroImage = { ...doc.heroImage, ...heroPatch };

  for (const field of ["inlineImages", "multiImages"]) {
    if (!Array.isArray(doc[field])) continue;
    const nextImages = doc[field].map((image) => ({ ...image, ...imagePatch(image) }));
    if (JSON.stringify(nextImages) !== JSON.stringify(doc[field])) patch[field] = nextImages;
  }

  return patch;
}

async function backupCollections(models = [], backupDir) {
  const targetDir = backupDir || path.join(__dirname, "..", "backups", `image-normalization-${new Date().toISOString().replace(/[:.]/g, "-")}`);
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

async function normalizeSeoImages(options = {}) {
  const docs = await SEOImage.find({}).lean();
  let changed = 0;
  const samples = [];
  for (const doc of docs) {
    const patch = imagePatch(doc);
    if (Object.keys(patch).length) {
      changed += 1;
      if (samples.length < 5) samples.push({ id: String(doc._id), patch });
      if (!options.dryRun) await SEOImage.updateOne({ _id: doc._id }, { $set: patch });
    }
  }
  return { model: SEOImage.modelName, scanned: docs.length, changed, dryRun: options.dryRun, samples };
}

async function normalizeContentImages(Model, options = {}) {
  const docs = await Model.find({}).lean();
  let changed = 0;
  const samples = [];
  for (const doc of docs) {
    const patch = normalizeEmbeddedImages(doc);
    if (Object.keys(patch).length) {
      changed += 1;
      if (samples.length < 5) samples.push({ id: String(doc._id), patch });
      if (!options.dryRun) await Model.updateOne({ _id: doc._id }, { $set: patch });
    }
  }
  return { model: Model.modelName, scanned: docs.length, changed, dryRun: options.dryRun, samples };
}

async function runNormalization(options = parseArgs()) {
  const models = [SEOImage, News, Report];
  const backup = options.skipBackup ? null : await backupCollections(models, options.backupDir);
  const results = [
    await normalizeSeoImages(options),
    await normalizeContentImages(News, options),
    await normalizeContentImages(Report, options),
  ];
  return { ok: true, dryRun: options.dryRun, backup, results };
}

async function main() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGO_URI or MONGODB_URI is required");
  await mongoose.connect(uri);
  console.log(JSON.stringify(await runNormalization(parseArgs()), null, 2));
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
  imagePatch,
  normalizeEmbeddedImages,
  parseArgs,
  runNormalization,
};
