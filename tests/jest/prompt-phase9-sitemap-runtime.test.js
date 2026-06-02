const express = require("express");
const request = require("supertest");

function createDoc(fields) {
  return {
    ...fields,
    toObject() {
      return { ...fields };
    },
  };
}

function createQuery(items) {
  const query = {
    sort: jest.fn(() => query),
    limit: jest.fn(() => Promise.resolve(items)),
    then: (resolve, reject) => Promise.resolve(items).then(resolve, reject),
    catch: (reject) => Promise.resolve(items).catch(reject),
  };
  return query;
}

describe("Phase 9 sitemap runtime routes", () => {
  let app;
  let newsFind;
  let reportFind;
  let contentFind;
  let imageFind;

  beforeEach(() => {
    jest.resetModules();
    process.env.SITE_URL = "https://example.com";
    process.env.SITE_NAME = "Example News";

    const recent = new Date().toISOString();
    const newsDocs = [
      createDoc({
        title: "Runtime News",
        slug: "runtime-news",
        status: "published",
        publisher: "Example News",
        language: "en",
        summary: "Runtime news summary",
        meta_keywords: ["runtime", "sitemap"],
        topics: ["validation"],
        updatedAt: recent,
        publishedAt: recent,
        published_at: recent,
        heroImage: {
          url: "https://cdn.example.com/runtime-news.jpg",
          caption: "Runtime caption",
          title: "Runtime image",
          city: "Dhaka",
          country: "BD",
        },
      }),
    ];
    const reportDocs = [
      createDoc({
        title: "Runtime Report",
        slug: "runtime-report",
        status: "published",
        summary: "Runtime report summary",
        updatedAt: recent,
        publishedAt: recent,
      }),
    ];
    const contentDocs = [
      createDoc({
        title: "Runtime Article",
        slug: "runtime-article",
        status: "published",
        canonicalUrl: "https://example.com/articles/runtime-article",
        updatedAt: recent,
        priority: 0.8,
        changeFrequency: "weekly",
      }),
    ];
    const imageDocs = [
      createDoc({
        title: "Standalone Runtime Image",
        caption: "Standalone image caption",
        cloudinary_secure_url: "https://cdn.example.com/standalone.jpg",
        image_url: "https://cdn.example.com/standalone.jpg",
        landing_page_url: "https://example.com/images/standalone",
        include_in_sitemap: true,
        allow_indexing: true,
        is_public: true,
        city: "Dhaka",
        country: "BD",
      }),
    ];

    newsFind = jest.fn(() => createQuery(newsDocs));
    reportFind = jest.fn(() => createQuery(reportDocs));
    contentFind = jest.fn(() => createQuery(contentDocs));
    imageFind = jest.fn(() => createQuery(imageDocs));

    jest.doMock("../../server/models/News", () => ({ find: newsFind }));
    jest.doMock("../../server/models/Report", () => ({ find: reportFind }));
    jest.doMock("../../server/models/content.model", () => ({ Content: { find: contentFind } }));
    jest.doMock("../../server/models/seoImage.model", () => ({ find: imageFind }));
    jest.doMock("../../server/services/indexing.service", () => ({ submitAllSearchEngines: jest.fn() }));

    const discoveryRoutes = require("../../server/routes/discovery.routes");
    const sitemapRoutes = require("../../server/routes/sitemap.routes");
    app = express();
    app.use(express.json());
    app.use("/", discoveryRoutes);
    app.use("/api/sitemap", sitemapRoutes);
  });

  test("serves DB-backed XML sitemaps with production cache headers", async () => {
    const sitemap = await request(app).get("/sitemap.xml").expect(200);
    expect(sitemap.headers["content-type"]).toMatch(/application\/xml; charset=utf-8/);
    expect(sitemap.headers["cache-control"]).toBe("public, max-age=3600");
    expect(sitemap.text).toContain("<loc>https://example.com/news/runtime-news</loc>");
    expect(sitemap.text).toContain("<loc>https://example.com/reports/runtime-report</loc>");
    expect(sitemap.text).toContain("<loc>https://example.com/articles/runtime-article</loc>");
    expect(newsFind).toHaveBeenCalledWith(expect.objectContaining({ status: "published" }));
    expect(contentFind).toHaveBeenCalledWith(expect.objectContaining({ status: "published" }));

    const imageSitemap = await request(app).get("/image-sitemap.xml").expect(200);
    expect(imageSitemap.headers["content-type"]).toMatch(/application\/xml; charset=utf-8/);
    expect(imageSitemap.headers["cache-control"]).toBe("public, max-age=3600");
    expect(imageSitemap.text).toContain('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"');
    expect(imageSitemap.text).toContain("<image:loc>https://cdn.example.com/standalone.jpg</image:loc>");
    expect(imageFind).toHaveBeenCalledWith(expect.objectContaining({
      include_in_sitemap: true,
      allow_indexing: true,
      is_public: true,
    }));

    const newsSitemap = await request(app).get("/news-sitemap.xml").expect(200);
    expect(newsSitemap.headers["content-type"]).toMatch(/application\/xml; charset=utf-8/);
    expect(newsSitemap.headers["cache-control"]).toBe("public, max-age=3600");
    expect(newsSitemap.text).toContain('xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"');
    expect(newsSitemap.text).toContain("<news:title>Runtime News</news:title>");
  });

  test("serves prompt alias sitemap routes and robots cache headers", async () => {
    const alias = await request(app).get("/api/sitemap/sitemap.xml").expect(200);
    expect(alias.headers["content-type"]).toMatch(/application\/xml; charset=utf-8/);
    expect(alias.headers["cache-control"]).toBe("public, max-age=3600");
    expect(alias.text).toContain("<loc>https://example.com/news/runtime-news</loc>");

    const robots = await request(app).get("/robots.txt").expect(200);
    expect(robots.headers["content-type"]).toMatch(/text\/plain; charset=utf-8/);
    expect(robots.headers["cache-control"]).toBe("public, max-age=3600");
    expect(robots.text).toContain("Disallow: /admin");
    expect(robots.text).toContain("Sitemap: https://example.com/sitemap.xml");
    expect(robots.text).toContain("Sitemap: https://example.com/image-sitemap.xml");
    expect(robots.text).toContain("Sitemap: https://example.com/news-sitemap.xml");
  });
});
