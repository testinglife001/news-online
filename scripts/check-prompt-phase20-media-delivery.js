const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const {
  deliveryStatus,
  filePathToUploadUrl,
  isStreamableAsset,
  mimeTypeForAsset,
  publicUploadUrl,
  renderAssetStaticOptions,
  setRenderAssetHeaders,
  uploadStaticRoot,
} = require(path.join(root, "server/services/renderAssetDelivery.service.js"));

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertIncludes(relativePath, text, label = text) {
  const content = read(relativePath);
  if (!content.includes(text)) {
    throw new Error(`${relativePath} is missing ${label}`);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertExport(modulePath, exportName) {
  const mod = require(path.join(root, modulePath));
  if (typeof mod[exportName] === "undefined") {
    throw new Error(`${modulePath} is missing export: ${exportName}`);
  }
}

function assertScript(name) {
  const packageJson = require(path.join(root, "package.json"));
  if (!packageJson.scripts?.[name]) {
    throw new Error(`package.json is missing script: ${name}`);
  }
}

function createMockResponse() {
  const headers = {};
  return {
    headers,
    setHeader(name, value) {
      headers[name] = value;
    },
  };
}

const originalEnv = {
  AI_RENDER_PUBLIC_BASE_URL: process.env.AI_RENDER_PUBLIC_BASE_URL,
  RENDER_ASSET_CACHE_CONTROL: process.env.RENDER_ASSET_CACHE_CONTROL,
  RENDER_ASSET_CORS_ORIGIN: process.env.RENDER_ASSET_CORS_ORIGIN,
  UPLOAD_DIR: process.env.UPLOAD_DIR,
};

try {
  process.env.AI_RENDER_PUBLIC_BASE_URL = "https://media.example.com";
  process.env.RENDER_ASSET_CACHE_CONTROL = "public, max-age=3600";
  process.env.RENDER_ASSET_CORS_ORIGIN = "*";

  const publicUrl = publicUploadUrl("rendered/story/final-video.mp4");
  assert(publicUrl === "https://media.example.com/uploads/rendered/story/final-video.mp4", "publicUploadUrl should build stable absolute media URL.");

  const filePath = path.join(uploadStaticRoot(), "rendered", "story", "final-video.mp4");
  assert(filePathToUploadUrl(filePath) === publicUrl, "filePathToUploadUrl should map upload file paths to public URLs.");
  assert(mimeTypeForAsset(filePath) === "video/mp4", "MP4 files should use video/mp4.");
  assert(isStreamableAsset(filePath), "MP4 files should be marked streamable.");

  const res = createMockResponse();
  setRenderAssetHeaders(res, filePath);
  assert(res.headers["Content-Type"] === "video/mp4", "Media headers should set video content type.");
  assert(res.headers["Accept-Ranges"] === "bytes", "Streamable media should advertise byte ranges.");
  assert(res.headers["Cache-Control"] === "public, max-age=3600", "Media headers should apply cache policy.");
  assert(res.headers["Access-Control-Allow-Origin"] === "*", "Media headers should allow configured CORS origin.");
  assert(res.headers["Content-Disposition"] === "inline", "Media should be served inline.");

  const options = renderAssetStaticOptions();
  assert(typeof options.setHeaders === "function", "Static media options must expose setHeaders.");
  assert(options.maxAge, "Static media options must set maxAge.");

  const status = deliveryStatus();
  assert(status.byteRanges === true, "Delivery status should advertise byte range support.");
  assert(status.publicBaseUrl === "https://media.example.com", "Delivery status should expose public base URL.");

  assertIncludes("server/server.js", "renderAssetStaticOptions", "render asset static middleware");
  assertIncludes("server/services/aiRenderWorker.service.js", "filePathToUploadUrl", "render worker public URL builder");
  assertIncludes("server/routes/aiRender.routes.js", 'router.get("/media-delivery"', "media delivery status route");
  assertIncludes("server/.env.example", "AI_RENDER_PUBLIC_BASE_URL=", "AI render public base env");
  assertIncludes("server/.env.example", "RENDER_ASSET_CACHE_CONTROL=", "render asset cache env");
  assertIncludes("README.md", "Prompt Phase 20", "Prompt Phase 20 documentation");
  assertExport("server/services/renderAssetDelivery.service.js", "renderAssetStaticOptions");
  assertExport("server/services/renderAssetDelivery.service.js", "filePathToUploadUrl");
  assertScript("check:media-delivery");

  console.log("Prompt Phase 20 media delivery checks passed.");
} finally {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}
