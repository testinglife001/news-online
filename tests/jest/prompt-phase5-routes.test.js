const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "../..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

describe("MERN prompt Phase 5 route and controller alignment", () => {
  test("article routes expose prompt CRUD and publish endpoints", () => {
    const source = read("server/routes/article.routes.js");
    expect(source).toContain('router.get("/", controller.list)');
    expect(source).toContain('router.post("/", auth, authorOnly, controller.create)');
    expect(source).toContain('router.get("/:slug", controller.getBySlug)');
    expect(source).toContain('router.put("/:id", auth, authorOnly, controller.update)');
    expect(source).toContain('router.delete("/:id", auth, authorOnly, controller.remove)');
    expect(source).toContain('router.post("/:id/publish", auth, authorOnly, controller.publish)');
  });

  test("image routes expose prompt upload, CRUD, embed, and Cloudinary sync endpoints", () => {
    const source = read("server/routes/image.routes.js");
    expect(source).toContain('router.post("/upload", controller.uploadMiddleware, controller.uploadImage)');
    expect(source).toContain('router.get("/", controller.listImages)');
    expect(source).toContain('router.get("/:idOrPublicId", controller.getImage)');
    expect(source).toContain('router.put("/:id", controller.updateImage)');
    expect(source).toContain('router.delete("/:id", controller.deleteImage)');
    expect(source).toContain('router.post("/:id/embed-metadata", controller.embedImageMetadata)');
    expect(source).toContain('router.post("/:id/sync-cloudinary", controller.syncImageCloudinaryMetadata)');
  });

  test("sitemap routes expose prompt root discovery endpoints", () => {
    const source = read("server/routes/sitemap.routes.js");
    expect(source).toContain('router.get("/sitemap.xml", controller.sitemap)');
    expect(source).toContain('router.get("/image-sitemap.xml", controller.imageSitemap)');
    expect(source).toContain('router.get("/news-sitemap.xml", controller.newsSitemap)');
    expect(source).toContain('router.get("/robots.txt", controller.robots)');
    expect(source).toContain('router.get("/rss.xml", controller.rssFeed)');
    expect(source).toContain('router.get("/atom.xml", controller.atomFeed)');
  });

  test("controllers expose prompt handlers and server mounts prompt route aliases", () => {
    const articleController = read("server/controllers/article.controller.js");
    const imageController = read("server/controllers/seoImage.controller.js");
    const server = read("server/server.js");

    ["async function list", "async function create", "async function getBySlug", "async function update", "async function remove", "async function publish"].forEach((signature) => {
      expect(articleController).toContain(signature);
    });
    expect(imageController).toContain("const embedImageMetadata");
    expect(server).toContain('app.use("/api/articles", require("./routes/article.routes"))');
    expect(server).toContain('app.use("/api/images", require("./routes/image.routes"))');
  });
});
