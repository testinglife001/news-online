const Article = require("../../server/models/article.model");
const SEOImage = require("../../server/models/seoImage.model");
const { buildSeoUploadPayload } = require("../../server/services/cloudinarySeo.service");
const { buildIndexNowPayload } = require("../../server/services/indexNow.service");
const {
  buildArticleSchema,
  buildFAQSchema,
  buildImageObjectSchema,
  buildSchemaGraph,
} = require("../../server/services/schema.service");
const {
  buildImageSitemapXml,
  buildNewsSitemapXml,
  buildRobotsTxt,
  buildSitemapXml,
} = require("../../server/services/sitemap.service");
const {
  buildExifToolTags,
  generateSeoFilename,
} = require("../../server/services/imageMetadata.service");

describe("SEO phase contracts", () => {
  test("content model generates SEO defaults and rejects non-HTTPS canonical URLs", async () => {
    const article = new Article({
      title: "Advanced SEO Test Article",
      summary: "Search-ready summary",
      content_html: "<p>Useful article content for search engines.</p>",
      canonical_url: "https://example.com/articles/advanced-seo-test-article",
    });

    await article.validate();

    expect(article.slug).toBe("advanced-seo-test-article");
    expect(article.seo_slug).toBe("advanced-seo-test-article");
    expect(article.meta_title).toBe("Advanced SEO Test Article");
    expect(article.reading_time).toBeGreaterThanOrEqual(1);

    const invalid = new Article({
      title: "Invalid Canonical",
      canonical_url: "http://example.com/not-allowed",
    });

    await expect(invalid.validate()).rejects.toThrow(/canonical/i);
  });

  test("image model fills required SEO image defaults", async () => {
    const image = new SEOImage({
      image_url: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
      title: "Blue Toyota Corolla in Dhaka",
      width: 1200,
      height: 630,
      checksum_sha256: "abc123",
      landing_page_url: "https://example.com/images/blue-toyota-corolla",
    });

    await image.validate();

    expect(image.alt_text).toBe("Blue Toyota Corolla in Dhaka");
    expect(image.dimensions.width).toBe(1200);
    expect(image.checksum).toBe("abc123");
    expect(image.canonical_url).toBe("https://example.com/images/blue-toyota-corolla");
  });

  test("image metadata helpers build SEO filenames and ExifTool tags", () => {
    const filename = generateSeoFilename({
      vehicle_make: "Toyota",
      vehicle_model: "Corolla",
      vehicle_year: 2024,
      vehicle_color: "Blue",
      city: "Dhaka",
      title: "Editorial Photo",
    }, "jpg");

    const tags = buildExifToolTags({
      title: "Editorial Photo",
      caption: "Blue Corolla in Dhaka",
      author: "News Desk",
      keywords: ["cars", "dhaka"],
      city: "Dhaka",
      country: "BD",
      canonical_url: "https://example.com/images/editorial-photo",
    });

    expect(filename).toBe("toyota-corolla-2024-blue-dhaka.jpg");
    expect(tags.Title).toBe("Editorial Photo");
    expect(tags.Keywords).toEqual(expect.arrayContaining(["cars", "dhaka"]));
    expect(tags["XMP-xmpRights:WebStatement"]).toBe("https://example.com/images/editorial-photo");
  });

  test("Cloudinary SEO payload includes tags context metadata and auto transformation", () => {
    const payload = buildSeoUploadPayload({
      title: "Blue Toyota Corolla",
      description: "A blue Corolla in Dhaka",
      alt_text: "Blue Toyota Corolla parked in Dhaka",
      caption: "Blue Corolla photo",
      category: "cars",
      vehicle_make: "Toyota",
      vehicle_model: "Corolla",
      vehicle_year: 2024,
      vehicle_color: "blue",
      city: "Dhaka",
      country: "BD",
      language: "en",
      tags: ["sedan"],
      ai_generated_tags: ["vehicle"],
      focus_keyword: "blue toyota corolla",
      canonical_url: "https://example.com/images/blue-toyota-corolla",
      seo_filename: "blue-toyota-corolla-dhaka.jpg",
    });

    expect(payload.uploadOptions.public_id).toBe("blue-toyota-corolla-dhaka");
    expect(payload.tags).toEqual(expect.arrayContaining(["cars", "toyota", "corolla", "2024", "blue", "dhaka", "bd", "en"]));
    expect(payload.context.alt).toBe("Blue Toyota Corolla parked in Dhaka");
    expect(payload.metadata.focus_keyword).toBe("blue toyota corolla");
    expect(payload.uploadOptions.transformation).toEqual([{ quality: "auto", fetch_format: "auto" }]);
  });

  test("Schema.org builders compose article image FAQ graph", () => {
    const article = buildArticleSchema({
      title: "SEO Article",
      meta_description: "Search description",
      canonical_url: "https://example.com/news/seo-article",
      author: "Editor",
      publisher: "News Online",
      og_image: "https://example.com/og.jpg",
      publish_date: "2026-06-02T00:00:00.000Z",
      updated_at: "2026-06-02T01:00:00.000Z",
    }, { url: "https://example.com", logo: "/logo.png" });
    const faq = buildFAQSchema([{ question: "What is SEO?", answer: "Search optimization." }]);
    const image = buildImageObjectSchema({
      title: "SEO image",
      cloudinary_secure_url: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
      thumbnail_url: "https://example.com/thumb.jpg",
      width: 1200,
      height: 630,
      license_url: "https://example.com/license",
      city: "Dhaka",
      country: "BD",
    });
    const graph = buildSchemaGraph([article, faq]);

    expect(article["@type"]).toBe("Article");
    expect(image["@type"]).toBe("ImageObject");
    expect(faq["@type"]).toBe("FAQPage");
    expect(graph["@graph"]).toHaveLength(2);
  });

  test("sitemap and robots builders produce discoverable XML directives", () => {
    const url = "https://example.com/news/seo-article";
    const sitemap = buildSitemapXml([{ loc: url, updatedAt: "2026-06-02T00:00:00.000Z" }]);
    const imageSitemap = buildImageSitemapXml([{ loc: url, images: [{ loc: "https://example.com/image.jpg", title: "Image" }] }]);
    const newsSitemap = buildNewsSitemapXml([{ loc: url, news: { title: "SEO Article", language: "en", publication_date: "2026-06-02T00:00:00.000Z" } }]);
    const robots = buildRobotsTxt({ siteUrl: "https://example.com", sitemapUrls: ["/sitemap.xml"], disallow: ["/admin"] });

    expect(sitemap).toContain("<urlset");
    expect(imageSitemap).toContain("image:image");
    expect(newsSitemap).toContain("news:news");
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Allow: /");
    expect(robots).toContain("Sitemap: https://example.com/sitemap.xml");
  });

  test("IndexNow payload derives host and key location", () => {
    const previousSiteUrl = process.env.SITE_URL;
    const previousKey = process.env.INDEXNOW_KEY;
    process.env.SITE_URL = "https://example.com";
    process.env.INDEXNOW_KEY = "test-key";

    const payload = buildIndexNowPayload(["https://example.com/news/seo-article"]);

    process.env.SITE_URL = previousSiteUrl;
    process.env.INDEXNOW_KEY = previousKey;

    expect(payload.host).toBe("example.com");
    expect(payload.key).toBe("test-key");
    expect(payload.keyLocation).toBe("https://example.com/test-key.txt");
    expect(payload.urlList).toEqual(["https://example.com/news/seo-article"]);
  });
});
