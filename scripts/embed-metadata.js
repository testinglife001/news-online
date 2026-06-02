#!/usr/bin/env node

require("dotenv").config({ path: require("path").join(__dirname, "..", "server", ".env") });

const path = require("path");
const { logger } = require("../server/utils/logger");
const {
  extractMetadata,
  imageMetadataService,
  mapExtractedMetadataToSeoFields,
  mergeMissingImageMetadata,
} = require("../server/services/imageMetadata.service");
const { generateAiSeoFields } = require("../server/services/imageSeoAi.service");

function parseArgs(argv) {
  const args = { outputPath: undefined };
  const positional = [];
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--output") args.outputPath = argv[++index];
    else if (value === "--json") args.json = true;
    else positional.push(value);
  }
  args.imagePath = positional[0];
  return args;
}

function buildAutoSeoInput(imagePath, extracted) {
  const fileName = path.basename(imagePath);
  const mapped = mapExtractedMetadataToSeoFields(extracted);
  return {
    original_filename: fileName,
    width: extracted.file?.width,
    height: extracted.file?.height,
    image_type: extracted.file?.format,
    ...mapped,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.imagePath) {
    console.error("Usage: node scripts/embed-metadata.js ./uploads/car.jpg [--output ./uploads/car.seo.jpg]");
    process.exit(1);
  }

  const extracted = await extractMetadata(args.imagePath);
  const seoInput = buildAutoSeoInput(args.imagePath, extracted);
  const seoMetadata = await generateAiSeoFields(seoInput, {
    provider: process.env.AI_SEO_PROVIDER || "auto",
    timeoutMs: Number(process.env.AI_SEO_TIMEOUT_MS || 12000),
    retries: Number(process.env.AI_SEO_RETRIES || 1),
  });
  const metadata = mergeMissingImageMetadata({ ...seoInput, ...seoMetadata }, extracted);
  const result = await imageMetadataService.embedMetadata(args.imagePath, metadata, args.outputPath);

  logger.info("metadata embedded", { imagePath: args.imagePath, outputPath: result.filePath });
  console.log(JSON.stringify({ ok: true, imagePath: args.imagePath, outputPath: result.filePath, seo: metadata }, null, 2));
}

main()
  .catch((error) => {
    logger.error("embed-metadata failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await imageMetadataService.close().catch(() => undefined);
  });
