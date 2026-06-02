#!/usr/bin/env node

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const SEOImage = require("../models/seoImage.model");
const { logger } = require("../utils/logger");
const { syncCloudinaryMetadata } = require("../services/cloudinary.service");
const { generateAiSeoFields } = require("../services/imageSeoAi.service");
const { extractImageMetadata, imageMetadataService, mergeMissingImageMetadata } = require("../services/imageMetadata.service");

function parseArgs(argv) {
  const args = {};
  const positional = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--file") args.filePath = argv[++index];
    else if (arg === "--cloudinary-only") args.cloudinaryOnly = true;
    else if (arg === "--extract-only") args.extractOnly = true;
    else positional.push(arg);
  }
  args.imageId = positional[0];
  return args;
}

async function connect() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGO_URI or MONGODB_URI is required");
  await mongoose.connect(uri);
}

async function syncExtractedMetadata(image, filePath) {
  const { exif, iptc, xmp } = await extractImageMetadata(filePath);
  const merged = mergeMissingImageMetadata(image.toObject ? image.toObject() : image, { exif, iptc, xmp });
  const seoMetadata = await generateAiSeoFields(merged, {
    provider: process.env.AI_SEO_PROVIDER || "auto",
    timeoutMs: Number(process.env.AI_SEO_TIMEOUT_MS || 12000),
    retries: Number(process.env.AI_SEO_RETRIES || 1),
  });

  image.embedded_metadata = { exif, iptc, xmp, synced_at: new Date() };
  image.set({ ...merged, ...seoMetadata });
  if (!image.width && exif.file?.width) image.width = exif.file.width;
  if (!image.height && exif.file?.height) image.height = exif.file.height;
  if (!image.mime_type && exif.file?.mime_type) image.mime_type = exif.file.mime_type;
  await image.save();
  return { exif, iptc, xmp };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  await connect();

  const filter = args.imageId ? { _id: args.imageId } : { cloudinary_public_id: { $exists: true, $ne: "" } };
  const images = await SEOImage.find(filter);
  const results = [];

  for (const image of images) {
    const result = { id: image.id, publicId: image.cloudinary_public_id };

    if (args.filePath && !args.cloudinaryOnly) {
      result.embedded = await syncExtractedMetadata(image, args.filePath);
    }

    if (!args.extractOnly && image.cloudinary_public_id) {
      const cloudinaryResult = await syncCloudinaryMetadata(image.cloudinary_public_id, image.toObject());
      image.cloudinary_context = cloudinaryResult.context || image.cloudinary_context;
      image.cloudinary_metadata = cloudinaryResult.metadata || image.cloudinary_metadata;
      await image.save();
      result.cloudinary = "synced";
    }

    results.push(result);
  }

  logger.info("metadata sync completed", { count: results.length });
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
