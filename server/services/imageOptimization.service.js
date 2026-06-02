const crypto = require("crypto");
const fs = require("fs-extra");
const path = require("path");

const sharp = require("sharp");
const { generateImageSeoFields, buildSeoFilename, slugify } = require("./imageSeo.service");
const { cloudinaryMetadataService } = require("./cloudinaryMetadata.service");
const { logger: defaultLogger } = require("../utils/logger");

function normalizeFormat(format, fallback = "jpg") {
  const value = String(format || fallback).toLowerCase();
  return value === "jpeg" ? "jpg" : value;
}

function unique(values = []) {
  return [...new Set((values || []).flat().filter(Boolean))];
}

function buildOptimizationPlan({ width = 1600, sizes, formats } = {}) {
  const availableWidth = Number(width || 1600);
  const targetSizes = unique(sizes || [320, 480, 768, 1024, 1280, 1600, 1920]).filter((size) => Number(size) <= availableWidth);
  const targetFormats = unique(formats || ["webp", "avif", "jpg"]).map((format) => normalizeFormat(format));
  return targetFormats.flatMap((format) =>
    targetSizes.map((size) => ({
      width: Number(size),
      format,
      quality: format === "avif" ? 58 : format === "webp" ? 76 : 82,
    }))
  );
}

function transformerForFormat(instance, format, quality) {
  if (format === "avif") return instance.avif({ quality, effort: 6 });
  if (format === "webp") return instance.webp({ quality, effort: 5 });
  if (format === "png") return instance.png({ compressionLevel: 9, adaptiveFiltering: true });
  return instance.jpeg({ quality, mozjpeg: true, progressive: true });
}

async function checksumSha256(filePath) {
  const buffer = await fs.readFile(filePath);
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

async function optimizeVariant(inputPath, outputPath, { width, format, quality } = {}) {
  await fs.ensureDir(path.dirname(outputPath));
  const pipeline = sharp(inputPath).rotate();
  const resized = width ? pipeline.resize({ width: Number(width), withoutEnlargement: true }) : pipeline;
  await transformerForFormat(resized, normalizeFormat(format), quality).toFile(outputPath);
  const [metadata, stats] = await Promise.all([sharp(outputPath).metadata(), fs.stat(outputPath)]);
  return {
    format: normalizeFormat(format),
    width: metadata.width,
    height: metadata.height,
    quality,
    file_path: outputPath,
    file_size: stats.size,
  };
}

async function generateThumbnail(inputPath, outputDir, image = {}, options = {}) {
  const sourceMetadata = await sharp(inputPath).metadata();
  const seo = generateImageSeoFields({ ...image, width: image.width || sourceMetadata.width, height: image.height || sourceMetadata.height });
  const basename = slugify(path.basename(seo.seo_filename, path.extname(seo.seo_filename))) || "seo-image";
  const format = normalizeFormat(options.format || "webp");
  const width = Number(options.width || 320);
  const outputPath = options.outputPath || path.join(outputDir, `${basename}-thumb.${format}`);
  const thumbnail = await optimizeVariant(inputPath, outputPath, {
    width,
    format,
    quality: options.quality || (format === "avif" ? 56 : format === "webp" ? 74 : 80),
  });

  return {
    ...thumbnail,
    url: options.publicBaseUrl ? `${options.publicBaseUrl.replace(/\/$/, "")}/${path.basename(outputPath)}` : undefined,
  };
}

class ImageOptimizationService {
  constructor(options = {}) {
    this.log = options.logger || defaultLogger.child("ImageOptimizationService");
  }

  buildSeoFilename(image = {}) {
    return buildSeoFilename(image);
  }

  buildOptimizationPlan(options = {}) {
    return buildOptimizationPlan(options);
  }

  async optimizeImageAsset(inputPath, outputDir, image = {}, options = {}) {
    if (!inputPath) throw new TypeError("inputPath is required");
    if (!outputDir) throw new TypeError("outputDir is required");

    const sourceMetadata = await sharp(inputPath).metadata();
    const seo = generateImageSeoFields({
      ...image,
      width: image.width || sourceMetadata.width,
      height: image.height || sourceMetadata.height,
      original_filename: image.original_filename || path.basename(inputPath),
    });
    const basename = slugify(path.basename(seo.seo_filename, path.extname(seo.seo_filename))) || "seo-image";
    const plan = buildOptimizationPlan({
      width: sourceMetadata.width,
      sizes: options.sizes,
      formats: options.formats,
    });

    await fs.ensureDir(outputDir);
    const derivatives = [];
    for (const item of plan) {
      const filename = `${basename}-${item.width}w.${item.format}`;
      const outputPath = path.join(outputDir, filename);
      const optimized = await optimizeVariant(inputPath, outputPath, item);
      derivatives.push({
        ...optimized,
        url: options.publicBaseUrl ? `${options.publicBaseUrl.replace(/\/$/, "")}/${filename}` : undefined,
      });
    }

    const thumbnail = options.thumbnail === false ? null : await generateThumbnail(inputPath, outputDir, image, options.thumbnailOptions || {});
    const source = {
      width: sourceMetadata.width,
      height: sourceMetadata.height,
      format: sourceMetadata.format,
      checksum_sha256: await checksumSha256(inputPath),
    };

    const result = {
      source,
      seo,
      derivatives,
      thumbnail,
    };

    if (options.syncCloudinary !== false) {
      result.cloudinary = await cloudinaryMetadataService.syncAfterOptimization(result, image, options.cloudinaryOptions || {});
    }

    return result;
  }

  async optimizeAndPrepareCloudinary(inputPath, outputDir, image = {}, options = {}) {
    return this.optimizeImageAsset(inputPath, outputDir, image, {
      ...options,
      syncCloudinary: false,
    });
  }

  async prepareCloudinaryMetadata(image = {}, optimizationResult = {}, options = {}) {
    return cloudinaryMetadataService.syncAfterOptimization(optimizationResult, image, options);
  }
}

const imageOptimizationService = new ImageOptimizationService();

module.exports = {
  ImageOptimizationService,
  buildOptimizationPlan,
  checksumSha256,
  generateThumbnail,
  imageOptimizationService,
  optimizeVariant,
  optimizeImageAsset: (...args) => imageOptimizationService.optimizeImageAsset(...args),
  optimizeImageFile: optimizeVariant,
  optimizeAndPrepareCloudinary: (...args) => imageOptimizationService.optimizeAndPrepareCloudinary(...args),
  prepareCloudinaryMetadata: (...args) => imageOptimizationService.prepareCloudinaryMetadata(...args),
};
