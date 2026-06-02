const fs = require("fs/promises");
const path = require("path");
const sharp = require("../server/node_modules/sharp");
const { optimizeImage } = require("../server/utils/imageOptimizer");
const {
  ALLOWED_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  TEMP_DIR,
} = require("../server/middleware/upload.middleware");

const root = path.join(__dirname, "..");
const tempRoot = path.join(root, `.tmp-phase6-image-optimization-${process.pid}-${Date.now()}`);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function cleanupTemp() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await fs.rm(tempRoot, { recursive: true, force: true });
      return;
    } catch (error) {
      if (attempt === 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
}

async function main() {
  await cleanupTemp();
  await fs.mkdir(tempRoot, { recursive: true });

  const input = path.join(tempRoot, "input.png");
  const outputDir = path.join(tempRoot, "processed");
  await sharp({
    create: {
      width: 1600,
      height: 900,
      channels: 3,
      background: "#1d4ed8",
    },
  }).png().toFile(input);

  const result = await optimizeImage(input, outputDir);

  const expected = {
    original: path.join(outputDir, "original.jpg"),
    webp: path.join(outputDir, "original.webp"),
    avif: path.join(outputDir, "original.avif"),
    thumbnail: path.join(outputDir, "thumbnail.webp"),
    ogImage: path.join(outputDir, "og-image.jpg"),
  };

  for (const [key, filePath] of Object.entries(expected)) {
    assert(await exists(filePath), `Missing optimized output: ${key}`);
    assert(result[key]?.path === filePath, `${key} result path mismatch`);
    assert(result[key]?.width > 0, `${key} width missing`);
    assert(result[key]?.height > 0, `${key} height missing`);
    assert(result[key]?.size > 0, `${key} size missing`);
  }

  assert(result.thumbnail.width === 300, "thumbnail width must be 300");
  assert(result.thumbnail.height === 200, "thumbnail height must be 200");
  assert(result.ogImage.width === 1200, "OG image width must be 1200");
  assert(result.ogImage.height === 630, "OG image height must be 630");

  [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
    "image/gif",
    "image/tiff",
  ].forEach((type) => assert(ALLOWED_TYPES.has(type), `Missing allowed MIME type: ${type}`));
  assert(MAX_IMAGE_UPLOAD_BYTES === 20 * 1024 * 1024, "Default max image upload size must be 20MB");
  assert(TEMP_DIR.endsWith(path.join("uploads", "temp")), "Temp upload directory must be uploads/temp");

  await cleanupTemp().catch(() => undefined);
  console.log("Prompt Phase 6 image optimization checks passed.");
}

main().catch(async (error) => {
  await cleanupTemp().catch(() => undefined);
  console.error("Prompt Phase 6 image optimization check failed:", error.message);
  process.exit(1);
});
