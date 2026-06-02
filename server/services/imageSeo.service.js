const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");

const sharp = require("sharp");

function compactText(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ");
}

function titleCase(value) {
  return compactText(value)
    .split(" ")
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");
}

function unique(values) {
  return [...new Set((values || []).flat().map((value) => compactText(value).toLowerCase()).filter(Boolean))];
}

function slugify(value) {
  return compactText(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function extensionFrom(input = {}, fallback = "jpg") {
  const raw = path.extname(input.original_filename || input.image_url || input.cloudinary_secure_url || "").replace(".", "");
  const ext = raw || fallback;
  return ext.toLowerCase() === "jpeg" ? "jpg" : ext.toLowerCase();
}

function vehicleOrProductParts(image = {}) {
  const objectParts = [
    image.product_brand || image.vehicle_make || image.brand,
    image.product_model || image.vehicle_model,
    image.vehicle_trim,
    image.product_name,
    image.vehicle_year,
    image.vehicle_color,
  ].filter(Boolean);
  return objectParts.length ? [...objectParts, image.city || image.locality].filter(Boolean) : [];
}

function fallbackParts(image = {}) {
  const seen = new Set();
  return [
    image.focus_keyword,
    image.title,
    image.subject,
    image.topic,
    image.category,
    image.city || image.locality,
    image.country,
  ].filter(Boolean).filter((part) => {
    const key = compactText(part).toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildSeoFilename(image = {}, options = {}) {
  const extension = options.extension || extensionFrom(image);
  const parts = vehicleOrProductParts(image);
  const basename = slugify((parts.length ? parts : fallbackParts(image)).join(" "));
  return `${basename || "seo-image"}.${extensionFrom({ original_filename: `image.${extension}` })}`;
}

function buildHumanTitle(image = {}) {
  const parts = vehicleOrProductParts(image);
  if (compactText(image.title)) return compactText(image.title);
  if (parts.length) return titleCase(parts.join(" "));
  return titleCase(
    compactText(image.caption || image.alt_text || image.alt || image.original_filename).replace(/\.[^.]+$/, "") ||
      image.focus_keyword ||
      image.category ||
      "Image"
  );
}

function generateImageSeoFields(image = {}) {
  const title = buildHumanTitle(image);
  const geo = [image.locality, image.city, image.state, image.country].filter(Boolean).join(", ");
  const subject = compactText(image.subject || image.topic || image.category || image.content_type);
  const brand = image.product_brand || image.vehicle_make;
  const model = image.product_model || image.vehicle_model;
  const objectPhrase = [image.vehicle_year, brand, model, image.vehicle_trim, image.vehicle_color].filter(Boolean).join(" ");
  const captionBase = compactText([objectPhrase || title, subject, geo].filter(Boolean).join(" - "));
  const altBase = compactText([objectPhrase || title, subject, geo].filter(Boolean).join(" in "));

  const keywords = unique([
    image.focus_keyword,
    image.category,
    image.subcategory,
    image.topic,
    image.niche,
    image.content_type,
    image.audience,
    image.intent,
    image.product_name,
    image.product_brand,
    image.product_model,
    image.vehicle_make,
    image.vehicle_model,
    image.vehicle_trim,
    image.vehicle_year,
    image.vehicle_color,
    image.vehicle_body_type,
    image.city,
    image.locality,
    image.state,
    image.country,
    image.language_name,
    image.dominant_color,
    image.image_type,
    image.objects_detected || [],
    image.brands_detected || [],
    image.landmarks_detected || [],
    image.keywords || [],
    image.tags || [],
    image.ai_generated_tags || [],
    image.custom_tags || [],
    image.geo_keywords || [],
  ]);

  const searchPhrases = unique([
    `${title} photo`,
    `${title} image`,
    geo && `${title} ${geo}`,
    objectPhrase && `${objectPhrase} photo`,
    objectPhrase && `${objectPhrase} ${image.city || ""}`,
    image.focus_keyword,
    image.search_phrases || [],
  ]);

  const caption = compactText(image.caption || captionBase || title);
  const altText = compactText(image.alt_text || altBase || caption || title);

  return {
    title,
    headline: compactText(image.headline || title),
    caption,
    alt_text: altText.slice(0, 160),
    altText: altText.slice(0, 160),
    short_description: compactText(image.short_description || image.description || caption).slice(0, 220),
    keywords,
    search_phrases: searchPhrases,
    seo_filename: image.seo_filename || buildSeoFilename({ ...image, title }),
    seoFilename: image.seoFilename || image.seo_filename || buildSeoFilename({ ...image, title }),
  };
}

function buildResponsiveImagePlan({ width = 1600, formats = ["webp", "avif", "jpg"], sizes } = {}) {
  const availableWidth = Number(width || 1600);
  const targetSizes = sizes || [320, 480, 768, 1024, 1280, 1600, 1920];
  return formats.flatMap((format) =>
    targetSizes
      .filter((size) => size <= availableWidth)
      .map((size) => ({
        width: size,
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

async function optimizeImageFile(inputPath, outputPath, options = {}) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  const format = options.format || extensionFrom({ original_filename: outputPath });
  const quality = options.quality || (format === "avif" ? 58 : format === "webp" ? 76 : 82);
  const base = sharp(inputPath).rotate();
  const resized = options.width ? base.resize({ width: Number(options.width), withoutEnlargement: true }) : base;
  await transformerForFormat(resized, format, quality).toFile(outputPath);
  const [metadata, stats] = await Promise.all([sharp(outputPath).metadata(), fs.stat(outputPath)]);
  return {
    format,
    width: metadata.width,
    height: metadata.height,
    quality,
    file_path: outputPath,
    file_size: stats.size,
  };
}

async function generateResponsiveDerivatives(inputPath, outputDir, image = {}, options = {}) {
  const sourceMetadata = await sharp(inputPath).metadata();
  const seo = generateImageSeoFields({ ...image, width: image.width || sourceMetadata.width, height: image.height || sourceMetadata.height });
  const basename = slugify(path.basename(seo.seo_filename, path.extname(seo.seo_filename))) || "seo-image";
  const plan = buildResponsiveImagePlan({
    width: sourceMetadata.width,
    formats: options.formats || ["webp", "avif", "jpg"],
    sizes: options.sizes,
  });

  await fs.mkdir(outputDir, { recursive: true });
  const derivatives = [];
  for (const item of plan) {
    const filename = `${basename}-${item.width}w.${item.format}`;
    const outputPath = path.join(outputDir, filename);
    const derivative = await optimizeImageFile(inputPath, outputPath, item);
    derivatives.push({
      ...derivative,
      url: options.publicBaseUrl ? `${options.publicBaseUrl.replace(/\/$/, "")}/${filename}` : undefined,
    });
  }

  return {
    source: {
      width: sourceMetadata.width,
      height: sourceMetadata.height,
      format: sourceMetadata.format,
      checksum_sha256: await checksumSha256(inputPath),
    },
    seo,
    derivatives,
  };
}

async function generateSeoImageAssets(inputPath, outputDir, image = {}, options = {}) {
  const formats = options.formats || ["webp", "avif", "jpg"];
  return generateResponsiveDerivatives(inputPath, outputDir, image, {
    ...options,
    formats,
  });
}

module.exports = {
  buildSeoFilename,
  buildResponsiveImagePlan,
  checksumSha256,
  generateImageSeoFields,
  generateSeoImageAssets,
  generateResponsiveDerivatives,
  optimizeImageFile,
  slugify,
};
