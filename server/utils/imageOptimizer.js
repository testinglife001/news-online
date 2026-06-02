const fs = require("fs/promises");
const path = require("path");
const sharp = require("sharp");

async function fileSize(filePath) {
  const stat = await fs.stat(filePath);
  return stat.size;
}

async function outputInfo(filePath) {
  const metadata = await sharp(filePath).metadata();
  return {
    path: filePath,
    format: metadata.format,
    width: metadata.width,
    height: metadata.height,
    size: await fileSize(filePath),
  };
}

async function optimizeImage(inputPath, outputDir, filename = "original") {
  console.log("[IMAGE_OPTIMIZER][optimizeImage]", inputPath);
  await fs.mkdir(outputDir, { recursive: true });
  const safeBase = path.basename(filename, path.extname(filename)).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "original";
  const usePromptDefaultNames = safeBase === "original";
  const paths = {
    original: path.join(outputDir, `${safeBase}.jpg`),
    webp: path.join(outputDir, `${safeBase}.webp`),
    avif: path.join(outputDir, `${safeBase}.avif`),
    thumbnail: path.join(outputDir, usePromptDefaultNames ? "thumbnail.webp" : `${safeBase}-thumbnail.webp`),
    ogImage: path.join(outputDir, usePromptDefaultNames ? "og-image.jpg" : `${safeBase}-og-image.jpg`),
  };

  await sharp(inputPath).rotate().jpeg({ quality: 85 }).toFile(paths.original);
  await sharp(inputPath).webp({ quality: 80 }).toFile(paths.webp);
  await sharp(inputPath).avif({ quality: 75 }).toFile(paths.avif);
  await sharp(inputPath).resize(300, 200, { fit: "cover" }).webp({ quality: 80 }).toFile(paths.thumbnail);
  await sharp(inputPath).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 85 }).toFile(paths.ogImage);

  return {
    original: await outputInfo(paths.original),
    webp: await outputInfo(paths.webp),
    avif: await outputInfo(paths.avif),
    thumbnail: await outputInfo(paths.thumbnail),
    ogImage: await outputInfo(paths.ogImage),
  };
}

module.exports = {
  optimizeImage,
};
