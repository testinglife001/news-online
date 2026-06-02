#!/usr/bin/env node

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const path = require("path");
const mongoose = require("mongoose");
const SEOImage = require("../models/seoImage.model");
const { logger } = require("../utils/logger");
const {
  embedAllMetadata,
  embedEXIF,
  embedIPTC,
  embedXMP,
  extractEXIF,
  extractIPTC,
  extractXMP,
  imageMetadataService,
} = require("../services/imageMetadata.service");
const { generateAiSeoFields } = require("../services/imageSeoAi.service");

function parseArgs(argv) {
  const args = { groups: ["exif", "iptc", "xmp"] };
  const positional = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--groups") args.groups = String(argv[++index] || "").split(",").map((item) => item.trim().toLowerCase());
    else if (arg === "--extract") args.extract = true;
    else positional.push(arg);
  }
  [args.filePath, args.imageId, args.outputPath] = positional;
  return args;
}

async function connect() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGO_URI or MONGODB_URI is required");
  await mongoose.connect(uri);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.filePath || (!args.extract && !args.imageId)) {
    console.error("Usage: node server/scripts/embed-metadata.js <filePath> <seoImageId> [outputPath] [--groups exif,iptc,xmp]");
    console.error("       node server/scripts/embed-metadata.js <filePath> --extract");
    process.exit(1);
  }

  if (args.extract) {
    const [exif, iptc, xmp] = await Promise.all([extractEXIF(args.filePath), extractIPTC(args.filePath), extractXMP(args.filePath)]);
    logger.info("metadata extracted", { filePath: args.filePath });
    console.log(JSON.stringify({ ok: true, exif, iptc, xmp }, null, 2));
    return;
  }

  await connect();
  const image = await SEOImage.findById(args.imageId).lean();
  if (!image) throw new Error(`SEOImage not found: ${args.imageId}`);

  const target = args.outputPath || path.join(path.dirname(args.filePath), `metadata-${path.basename(args.filePath)}`);
  const seoMetadata = await generateAiSeoFields(image, {
    provider: process.env.AI_SEO_PROVIDER || "auto",
    timeoutMs: Number(process.env.AI_SEO_TIMEOUT_MS || 12000),
    retries: Number(process.env.AI_SEO_RETRIES || 1),
  });
  const enrichedImage = { ...image, ...seoMetadata };
  let result;
  if (args.groups.length === 3 && args.groups.includes("exif") && args.groups.includes("iptc") && args.groups.includes("xmp")) {
    result = await embedAllMetadata(args.filePath, target, enrichedImage);
  } else {
    result = { filePath: target, metadata: {} };
    let source = args.filePath;
    if (args.groups.includes("exif")) {
      result = await embedEXIF(source, target, enrichedImage);
      source = target;
    }
    if (args.groups.includes("iptc")) {
      result = await embedIPTC(source, target, enrichedImage);
      source = target;
    }
    if (args.groups.includes("xmp")) {
      result = await embedXMP(source, target, enrichedImage);
    }
  }

  logger.info("metadata embedded", { filePath: args.filePath, outputPath: result.filePath, imageId: args.imageId });
  console.log(JSON.stringify({ ok: true, outputPath: result.filePath, metadata: result.metadata }, null, 2));
}

main()
  .catch((error) => {
    logger.error("embed-metadata failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await imageMetadataService.close().catch(() => undefined);
    await mongoose.disconnect().catch(() => undefined);
  });
