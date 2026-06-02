const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertIncludes(file, text, label = text) {
  const source = read(file);
  if (!source.includes(text)) {
    throw new Error(`${file} is missing ${label}`);
  }
}

const checks = [
  ["server/routes/article.routes.js", 'router.get("/", controller.list)', "article list route"],
  ["server/routes/article.routes.js", 'router.post("/", auth, authorOnly, controller.create)', "article create route"],
  ["server/routes/article.routes.js", 'router.get("/:slug", controller.getBySlug)', "article by slug route"],
  ["server/routes/article.routes.js", 'router.put("/:id", auth, authorOnly, controller.update)', "article update route"],
  ["server/routes/article.routes.js", 'router.delete("/:id", auth, authorOnly, controller.remove)', "article delete route"],
  ["server/routes/article.routes.js", 'router.post("/:id/publish", auth, authorOnly, controller.publish)', "article publish route"],
  ["server/routes/image.routes.js", 'router.post("/upload", controller.uploadMiddleware, controller.uploadImage)', "image upload route"],
  ["server/routes/image.routes.js", 'router.get("/", controller.listImages)', "image list route"],
  ["server/routes/image.routes.js", 'router.get("/:idOrPublicId", controller.getImage)', "image by id route"],
  ["server/routes/image.routes.js", 'router.put("/:id", controller.updateImage)', "image update route"],
  ["server/routes/image.routes.js", 'router.delete("/:id", controller.deleteImage)', "image delete route"],
  ["server/routes/image.routes.js", 'router.post("/:id/embed-metadata", controller.embedImageMetadata)', "image embed metadata route"],
  ["server/routes/image.routes.js", 'router.post("/:id/sync-cloudinary", controller.syncImageCloudinaryMetadata)', "image sync cloudinary route"],
  ["server/routes/sitemap.routes.js", 'router.get("/sitemap.xml", controller.sitemap)', "sitemap route"],
  ["server/routes/sitemap.routes.js", 'router.get("/image-sitemap.xml", controller.imageSitemap)', "image sitemap route"],
  ["server/routes/sitemap.routes.js", 'router.get("/news-sitemap.xml", controller.newsSitemap)', "news sitemap route"],
  ["server/routes/sitemap.routes.js", 'router.get("/robots.txt", controller.robots)', "robots route"],
  ["server/routes/sitemap.routes.js", 'router.get("/rss.xml", controller.rssFeed)', "rss route"],
  ["server/routes/sitemap.routes.js", 'router.get("/atom.xml", controller.atomFeed)', "atom route"],
  ["server/controllers/article.controller.js", "async function publish", "article publish controller"],
  ["server/controllers/seoImage.controller.js", "const embedImageMetadata", "image embed metadata controller"],
  ["server/server.js", 'app.use("/api/articles", require("./routes/article.routes"))', "/api/articles mount"],
  ["server/server.js", 'app.use("/api/images", require("./routes/image.routes"))', "/api/images mount"],
];

try {
  checks.forEach(([file, text, label]) => assertIncludes(file, text, label));
  console.log("Prompt Phase 5 route checks passed.");
} catch (error) {
  console.error("Prompt Phase 5 route check failed:", error.message);
  process.exit(1);
}
