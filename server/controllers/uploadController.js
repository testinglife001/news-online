const multer = require("multer");
const fs = require("fs");
const path = require("path");
const cloudinary = require("../config/cloudinary");
const MediaAsset = require("../models/MediaAsset");
const { logOperationalEvent } = require("../utils/operationalEvents");

const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const safeExt = path.extname(file.originalname || "").toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: Number(process.env.MAX_UPLOAD_BYTES || 5 * 1024 * 1024),
  },
  fileFilter: (req, file, cb) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      const error = new Error("Only JPG, PNG, WEBP, and GIF images are allowed");
      error.statusCode = 400;
      return cb(error);
    }
    cb(null, true);
  },
});

exports.uploadMiddleware = upload.single("image");

exports.uploadImage = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Image file is required" });
  }

  try {
    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: process.env.CLOUDINARY_FOLDER || "bbc-news",
      resource_type: "image",
    });

    // Keep a central media library record to support future reuse inside editors.
    await MediaAsset.findOneAndUpdate(
      { url: result.secure_url },
      {
        $set: {
          publicId: result.public_id,
          filename: req.file.originalname,
          mimeType: req.file.mimetype,
          size: req.file.size,
          width: result.width,
          height: result.height,
        },
        $inc: { usageCount: 1 },
      },
      { upsert: true, setDefaultsOnInsert: true }
    );

    res.json({
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (error) {
    console.error("uploadImage failed", error);
    await logOperationalEvent({
      type: "upload_failure",
      severity: "error",
      message: "Image upload failed.",
      actor: req.userInfo,
      metadata: {
        filename: req.file?.originalname,
        mimeType: req.file?.mimetype,
        size: req.file?.size,
        error: error.message,
      },
    });
    res.status(500).json({ success: false, message: "Image upload failed" });
  } finally {
    fs.promises.unlink(req.file.path).catch(() => {});
  }
};
