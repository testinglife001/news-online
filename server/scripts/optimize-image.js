#!/usr/bin/env node

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const path = require("path");
const mongoose = require("mongoose");
const SEOImage = require("../models/seoImage.model");
const { generateImageSeoFields, generateResponsiveDerivatives } = require("../services/imageSeo.service");

function parseArgs(argv) {
  const args = { formats: ["webp", "avif", "jpg"] };
  const positional = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--out") args.outputDir = argv[++index];
    else if (arg === "--formats") args.formats = String(argv[++index] || "").split(",").map((item) => item.trim()).filter(Boolean);
    else if (arg === "--sizes") args.sizes = String(argv[++index] || "").split(",").map((item) => Number(item.trim())).filter(Boolean);
    else if (arg === "--public-base-url") args.publicBaseUrl = argv[++index];
    else positional.push(arg);
  }
  [args.filePath, args.imageId] = positional;
  return args;
}

async function connectIfNeeded(imageId) {
  if (!imageId) return;
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGO_URI or MONGODB_URI is required when imageId is provided");
  await mongoose.connect(uri);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.filePath) {
    console.error("Usage: node server/scripts/optimize-image.js <filePath> [seoImageId] [--out outputDir] [--formats webp,avif,jpg] [--sizes 320,768,1280] [--public-base-url /images]");
    process.exit(1);
  }

  await connectIfNeeded(args.imageId);
  const image = args.imageId ? await SEOImage.findById(args.imageId) : null;
  if (args.imageId && !image) throw new Error(`SEOImage not found: ${args.imageId}`);

  const outputDir = args.outputDir || path.join(path.dirname(args.filePath), "responsive");
  const result = await generateResponsiveDerivatives(args.filePath, outputDir, image?.toObject() || { original_filename: path.basename(args.filePath) }, {
    formats: args.formats,
    sizes: args.sizes,
    publicBaseUrl: args.publicBaseUrl,
  });

  if (image) {
    Object.assign(image, {
      ...generateImageSeoFields({ ...image.toObject(), ...result.seo }),
      width: image.width || result.source.width,
      height: image.height || result.source.height,
      checksum_sha256: image.checksum_sha256 || result.source.checksum_sha256,
      responsive_derivatives: result.derivatives,
    });
    await image.save();
  }

  console.log(JSON.stringify({ ok: true, ...result }, null, 2));
}

main()
  .catch((error) => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => undefined);
  });
