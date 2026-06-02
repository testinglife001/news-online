#!/usr/bin/env node

require("dotenv").config({ path: require("path").join(__dirname, "..", "server", ".env") });

const fs = require("fs-extra");
const path = require("path");
const mongoose = require("mongoose");
const SEOImage = require("../server/models/seoImage.model");
const { logger } = require("../server/utils/logger");
const { buildCloudinaryUploadOptions, syncCloudinaryMetadata } = require("../server/services/cloudinary.service");
const { generateAiSeoFields } = require("../server/services/imageSeoAi.service");
const {
  extractMetadata,
  imageMetadataService,
  mapExtractedMetadataToSeoFields,
  mergeMissingImageMetadata,
} = require("../server/services/imageMetadata.service");

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--id") args.imageId = argv[++index];
    else if (value === "--file") args.filePath = argv[++index];
    else if (value === "--limit") args.limit = Number(argv[++index]);
    else if (value === "--dry-run") args.dryRun = true;
  }
  return args;
}

async function connect() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGO_URI or MONGODB_URI is required");
  await mongoose.connect(uri);
}

function resolveLocalImagePath(image, overridePath) {
  if (overridePath) return overridePath;
  return (
    image.local_path ||
    image.localPath ||
    image.file_path ||
    image.filePath ||
    image.source_path ||
    image.sourcePath ||
    image.image_path ||
    image.imagePath ||
    image.original_path ||
    image.originalPath ||
    image.path ||
    null
  );
}

async function syncOne(imageDoc, overridePath, dryRun = false) {
  const image = imageDoc.toObject ? imageDoc.toObject() : imageDoc;
  const filePath = resolveLocalImagePath(image, overridePath);
  if (!filePath) {
    return { id: String(image._id || image.id), skipped: true, reason: "missing local image path" };
  }

  if (!await fs.pathExists(filePath)) {
    return { id: String(image._id || image.id), skipped: true, reason: `file not found: ${filePath}` };
  }

  const extracted = await extractMetadata(filePath);
  const mapped = mapExtractedMetadataToSeoFields(extracted);
  const seoInput = {
    ...image,
    original_filename: path.basename(filePath),
    width: extracted.file?.width || image.width,
    height: extracted.file?.height || image.height,
    image_type: extracted.file?.format || image.image_type,
    ...mapped,
  };
  const seoMetadata = await generateAiSeoFields(seoInput, {
    provider: process.env.AI_SEO_PROVIDER || "auto",
    timeoutMs: Number(process.env.AI_SEO_TIMEOUT_MS || 12000),
    retries: Number(process.env.AI_SEO_RETRIES || 1),
  });
  const merged = mergeMissingImageMetadata({ ...image, ...seoMetadata }, extracted);
  const cloudinaryReady = buildCloudinaryUploadOptions(merged);

  if (!dryRun) {
    imageDoc.set({
      ...merged,
      embedded_metadata: {
        exif: extracted.exif,
        iptc: extracted.iptc,
        xmp: extracted.xmp,
        synced_at: new Date(),
      },
      cloudinary_context: cloudinaryReady.context,
      cloudinary_metadata: cloudinaryReady.metadata,
      cloudinary_tags: cloudinaryReady.tags,
      width: merged.width || extracted.file?.width || image.width,
      height: merged.height || extracted.file?.height || image.height,
      mime_type: merged.mime_type || extracted.file?.mime_type || image.mime_type,
    });
    await imageDoc.save();
  }

  return {
    id: String(image._id || image.id),
    filePath,
    seo: seoMetadata,
    cloudinary: cloudinaryReady,
    dryRun,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  await connect();

  const filter = args.imageId ? { _id: args.imageId } : {};
  const images = await SEOImage.find(filter).limit(args.limit && Number.isFinite(args.limit) ? args.limit : 0);
  const results = [];

  for (const image of images) {
    results.push(await syncOne(image, args.filePath, args.dryRun));
  }

  logger.info("metadata sync completed", { count: results.length, dryRun: Boolean(args.dryRun) });
  console.log(JSON.stringify({ ok: true, count: results.length, results }, null, 2));
}

main()
  .catch((error) => {
    logger.error("sync-metadata failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await imageMetadataService.close().catch(() => undefined);
    await mongoose.disconnect().catch(() => undefined);
  });
