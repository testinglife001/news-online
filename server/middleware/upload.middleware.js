const fs = require("fs");
const path = require("path");
const multer = require("multer");

const TEMP_DIR = path.join(__dirname, "..", "uploads", "temp");
const MAX_IMAGE_UPLOAD_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/tiff",
]);

fs.mkdirSync(TEMP_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, TEMP_DIR);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const base = path.basename(file.originalname || "image", ext).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
    cb(null, `${Date.now()}-${base || "image"}${ext || ".jpg"}`);
  },
});

function fileFilter(_req, file, cb) {
  if (!ALLOWED_TYPES.has(file.mimetype)) {
    return cb(new Error(`Unsupported image type: ${file.mimetype}`));
  }
  return cb(null, true);
}

const uploadImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: Number(process.env.MAX_UPLOAD_BYTES || MAX_IMAGE_UPLOAD_BYTES) },
});

module.exports = {
  ALLOWED_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  TEMP_DIR,
  uploadImage,
};
