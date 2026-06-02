const {
  ImageMetadataService,
  buildExifToolTags,
} = require("../../server/services/imageMetadata.service");
const {
  CloudinaryService,
} = require("../../server/services/cloudinary.service");
const {
  IndexNowService,
  buildIndexNowPayload,
} = require("../../server/services/indexNow.service");
const {
  SchemaBuilderService,
} = require("../../server/services/schemaBuilder.service");
const {
  SitemapGeneratorService,
} = require("../../server/services/sitemapGenerator.service");

describe("MERN prompt Phase 4 service alignment", () => {
  test("ImageMetadataService exposes prompt methods and builds ExifTool tags", () => {
    const service = Object.create(ImageMetadataService.prototype);
    const generated = service.generateSeoMetadata({
      title: "Dhaka Toyota",
      caption: "Toyota in Dhaka",
      keywords: ["vehicle"],
      tags: ["dhaka"],
      vehicleMake: "Toyota",
      author: "News Desk",
      copyrightOwner: "News Online",
      city: "Dhaka",
      country: "BD",
      canonicalUrl: "https://example.com/images/dhaka-toyota",
    });
    const tags = buildExifToolTags(generated);

    expect(generated.title).toBe("Dhaka Toyota");
    expect(generated.keywords).toEqual(expect.arrayContaining(["vehicle", "dhaka", "Toyota"]));
    expect(tags.Title).toBe("Dhaka Toyota");
    expect(tags.Keywords).toEqual(expect.arrayContaining(["vehicle", "dhaka", "Toyota"]));
  });

  test("CloudinaryService class exposes prompt methods", () => {
    const service = new CloudinaryService();
    expect(typeof service.uploadImage).toBe("function");
    expect(typeof service.updateMetadata).toBe("function");
    expect(typeof service.generateTransformations).toBe("function");
  });

  test("SchemaBuilderService builds prompt JSON-LD shapes", () => {
    const service = new SchemaBuilderService();
    const article = service.buildArticleSchema({
      title: "SEO Article",
      metaDescription: "Search description",
      canonicalUrl: "https://example.com/a",
      author: "Editor",
      publisher: "News Online",
    }, { url: "https://example.com" });
    const faq = service.buildFAQSchema([{ question: "Q?", answer: "A." }]);

    expect(article["@type"]).toBe("Article");
    expect(article.mainEntityOfPage["@id"]).toBe("https://example.com/a");
    expect(faq["@type"]).toBe("FAQPage");
  });

  test("SitemapGeneratorService builds XML and robots output", async () => {
    const service = new SitemapGeneratorService();
    const sitemap = await service.generateXMLSitemap([{ loc: "https://example.com/a", sitemapInclude: true }]);
    const imageSitemap = await service.generateImageSitemap([{ image_url: "https://example.com/i.jpg", landing_page_url: "https://example.com/a", title: "Image" }]);
    const newsSitemap = await service.generateNewsSitemap([{ loc: "https://example.com/a", title: "News", publishedAt: "2026-06-02T00:00:00.000Z" }]);
    const robots = await service.generateRobotsTxt({ siteUrl: "https://example.com" });

    expect(sitemap).toContain("<urlset");
    expect(imageSitemap).toContain("image:image");
    expect(newsSitemap).toContain("news:news");
    expect(robots).toContain("Sitemap: https://example.com/sitemap.xml");
    expect(robots).toContain("Sitemap: https://example.com/image-sitemap.xml");
    expect(robots).toContain("Sitemap: https://example.com/news-sitemap.xml");
  });

  test("IndexNowService uses the shared IndexNow payload contract", async () => {
    const service = new IndexNowService();
    expect(typeof service.submitUrl).toBe("function");

    const payload = buildIndexNowPayload(["https://example.com/a"], {
      siteUrl: "https://example.com",
      key: "phase4-key",
    });
    expect(payload).toEqual({
      host: "example.com",
      key: "phase4-key",
      keyLocation: "https://example.com/phase4-key.txt",
      urlList: ["https://example.com/a"],
    });
  });
});
