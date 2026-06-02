#!/usr/bin/env node

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const { logger } = require("../utils/logger");
const { imageMetadataService } = require("../services/imageMetadata.service");

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error("Usage: node server/scripts/extract-metadata.js <imagePath>");
    process.exit(1);
  }

  const metadata = await imageMetadataService.extractMetadata(filePath);
  logger.info("extracted metadata", { filePath });
  console.log(JSON.stringify({ ok: true, ...metadata }, null, 2));
}

main()
  .catch((error) => {
    logger.error("metadata extraction failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await imageMetadataService.close().catch(() => undefined);
  });
