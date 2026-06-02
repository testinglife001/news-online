const {
  buildImageSitemapXml,
  buildNewsSitemapXml,
  buildRobotsTxt,
  buildSitemapIndex,
  buildSitemapXml,
} = require("../../server/services/sitemap.service");
const {
  buildArticleSchema,
  buildBreadcrumbSchema,
  buildImageObjectSchema,
  buildNewsSchema,
  buildOrganizationSchema,
  buildReportSchema,
} = require("../../server/services/schemaOrg.service");

describe("sitemap generation and Schema.org JSON-LD", () => {
  test("generates standard, image, news, robots, and sitemap index XML", () => {
    const sitemap = buildSitemapXml([{ loc: "https://example.com/news/a", updatedAt: "2026-05-28", priority: 0.8 }]);
    expect(sitemap).toContain("<loc>https://example.com/news/a</loc>");

    const image = buildImageSitemapXml([{ loc: "https://example.com/news/a", images: [{ loc: "https://cdn.example.com/a.jpg", caption: "Caption", title: "Title", license: "https://example.com/license", geo_location: "Dhaka, BD" }] }]);
    expect(image).toContain("xmlns:image");
    expect(image).toContain("<image:license>https://example.com/license</image:license>");
    expect(image).toContain("<image:geo_location>Dhaka, BD</image:geo_location>");

    const news = buildNewsSitemapXml([{ loc: "https://example.com/news/a", news: { publication_name: "News Online", language: "en", publication_date: "2026-05-28", title: "Title", keywords: "seo, image" } }]);
    expect(news).toContain("xmlns:news");
    expect(news).toContain("<news:keywords>seo, image</news:keywords>");

    expect(buildSitemapIndex(["/sitemap.xml"], "https://example.com")).toContain("https://example.com/sitemap.xml");
    expect(buildRobotsTxt({ siteUrl: "https://example.com", sitemapUrls: ["/sitemap.xml"] })).toContain("Sitemap: https://example.com/sitemap.xml");
  });

  test("generates valid JSON-LD builders", () => {
    const content = {
      title: "Structured Data Story",
      summary: "Structured data description",
      meta_keywords: ["schema", "seo"],
      published_at: "2026-05-28",
      author: "News Desk",
      publisher: "News Online",
      language: "en",
      canonical_url: "https://example.com/news/structured-data-story",
      og_image: "https://cdn.example.com/story.jpg",
    };

    expect(buildArticleSchema(content)["@type"]).toBe("Article");
    expect(buildNewsSchema(content)["@type"]).toBe("NewsArticle");
    expect(buildReportSchema(content)["@type"]).toBe("Report");
    expect(buildImageObjectSchema({ image_url: content.og_image, title: content.title })["@type"]).toBe("ImageObject");
    expect(buildBreadcrumbSchema([{ name: "Home", url: "https://example.com" }])["@type"]).toBe("BreadcrumbList");
    expect(buildOrganizationSchema({ name: "News Online", url: "https://example.com" })["@type"]).toBe("Organization");
  });
});
