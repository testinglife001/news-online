const path = require("path");

const DEFAULT_UPLOAD_ROOT = path.join(__dirname, "..", "uploads");
const VIDEO_EXTENSIONS = new Set([".mp4", ".mov", ".webm", ".m4v"]);
const AUDIO_EXTENSIONS = new Set([".mp3", ".m4a", ".wav", ".ogg"]);

function uploadStaticRoot() {
  return process.env.UPLOAD_DIR || DEFAULT_UPLOAD_ROOT;
}

function publicMediaBaseUrl() {
  return (
    process.env.AI_RENDER_PUBLIC_BASE_URL ||
    process.env.SOCIAL_MEDIA_PUBLIC_BASE_URL ||
    process.env.PUBLIC_BASE_URL ||
    process.env.BASE_URL ||
    ""
  ).replace(/\/$/, "");
}

function normalizeUploadRelativePath(value = "") {
  return String(value || "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^uploads\/?/i, "");
}

function publicUploadUrl(relativePath = "") {
  const cleanPath = normalizeUploadRelativePath(relativePath);
  const relativeUrl = `/uploads/${cleanPath}`;
  const base = publicMediaBaseUrl();
  return base ? `${base}${relativeUrl}` : relativeUrl;
}

function filePathToUploadUrl(filePath = "") {
  const rel = path.relative(uploadStaticRoot(), filePath).replace(/\\/g, "/");
  return publicUploadUrl(rel);
}

function mimeTypeForAsset(filePath = "") {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".mp4" || ext === ".m4v") return "video/mp4";
  if (ext === ".mov") return "video/quicktime";
  if (ext === ".webm") return "video/webm";
  if (ext === ".mp3") return "audio/mpeg";
  if (ext === ".m4a") return "audio/mp4";
  if (ext === ".wav") return "audio/wav";
  if (ext === ".ogg") return "audio/ogg";
  if (ext === ".svg") return "image/svg+xml";
  return "";
}

function isStreamableAsset(filePath = "") {
  const ext = path.extname(filePath).toLowerCase();
  return VIDEO_EXTENSIONS.has(ext) || AUDIO_EXTENSIONS.has(ext);
}

function setRenderAssetHeaders(res, filePath = "") {
  const mimeType = mimeTypeForAsset(filePath);
  if (mimeType) res.setHeader("Content-Type", mimeType);
  res.setHeader("Cache-Control", process.env.RENDER_ASSET_CACHE_CONTROL || "public, max-age=31536000, immutable");
  res.setHeader("Access-Control-Allow-Origin", process.env.RENDER_ASSET_CORS_ORIGIN || "*");
  res.setHeader("Content-Disposition", "inline");
  if (isStreamableAsset(filePath)) {
    res.setHeader("Accept-Ranges", "bytes");
  }
}

function renderAssetStaticOptions() {
  return {
    fallthrough: true,
    maxAge: process.env.RENDER_ASSET_MAX_AGE || "365d",
    setHeaders: setRenderAssetHeaders,
  };
}

function deliveryStatus() {
  return {
    uploadRoot: uploadStaticRoot(),
    publicBaseUrl: publicMediaBaseUrl(),
    uploadsPath: "/uploads",
    cacheControl: process.env.RENDER_ASSET_CACHE_CONTROL || "public, max-age=31536000, immutable",
    corsOrigin: process.env.RENDER_ASSET_CORS_ORIGIN || "*",
    byteRanges: true,
    streamableExtensions: [...VIDEO_EXTENSIONS, ...AUDIO_EXTENSIONS],
  };
}

module.exports = {
  deliveryStatus,
  filePathToUploadUrl,
  isStreamableAsset,
  mimeTypeForAsset,
  normalizeUploadRelativePath,
  publicMediaBaseUrl,
  publicUploadUrl,
  renderAssetStaticOptions,
  setRenderAssetHeaders,
  uploadStaticRoot,
};
