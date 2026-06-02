#!/usr/bin/env node

require("dotenv").config({ path: require("path").join(__dirname, "..", "server", ".env") });

const { logger } = require("../server/utils/logger");
const { extractMetadata, imageMetadataService } = require("../server/services/imageMetadata.service");

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error("Usage: node scripts/extract-metadata.js ./uploads/car.jpg");
    process.exit(1);
  }

  const metadata = await extractMetadata(filePath);
  logger.info("metadata extracted", { filePath });
  console.log(
    JSON.stringify(
      {
        ok: true,
        file: metadata.file,
        exif: metadata.exif,
        iptc: metadata.iptc,
        xmp: metadata.xmp,
        seo: metadata.seo,
      },
      null,
      2
    )
  );
}

main()
  .catch((error) => {
    logger.error("extract-metadata failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await imageMetadataService.close().catch(() => undefined);
  });
