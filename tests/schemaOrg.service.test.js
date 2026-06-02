const {
  buildArticleSchema,
  buildImageObjectSchema,
  buildBreadcrumbSchema,
  buildNewsSchema,
  buildReportSchema,
} = require("../server/services/schemaOrg.service");

describe("schemaOrg.service", () => {
  test("buildArticleSchema emits Article JSON-LD", () => {
    const schema = buildArticleSchema(
      {
        title: "Market Report",
        meta_description: "Daily market summary",
        author: "Editor",
        language: "en",
        canonical_url: "https://example.com/reports/market-report",
        heroImage: { image_url: "https://cdn.example.com/hero.jpg" },
      },
      { name: "News Online", url: "https://example.com" }
    );

    expect(schema["@type"]).toBe("Article");
    expect(schema.headline).toBe("Market Report");
    expect(schema.publisher.name).toBe("News Online");
    expect(schema.url).toBe("https://example.com/reports/market-report");
    expect(schema.mainEntityOfPage["@id"]).toBe("https://example.com/reports/market-report");
    expect(schema.image).toContain("https://cdn.example.com/hero.jpg");
  });

  test("buildNewsSchema and buildReportSchema emit specific JSON-LD types", () => {
    expect(buildNewsSchema({ title: "News", canonical_url: "https://example.com/news/a" })["@type"]).toBe("NewsArticle");
    expect(buildReportSchema({ title: "Report", canonical_url: "https://example.com/reports/a" })["@type"]).toBe("Report");
  });

  test("buildImageObjectSchema emits ImageObject JSON-LD", () => {
    const schema = buildImageObjectSchema({
      image_url: "https://cdn.example.com/image.jpg",
      title: "Toyota Corolla",
      caption: "Toyota Corolla in Dhaka",
      license_url: "https://example.com/license",
    });

    expect(schema["@type"]).toBe("ImageObject");
    expect(schema.contentUrl).toBe("https://cdn.example.com/image.jpg");
    expect(schema.url).toBe("https://cdn.example.com/image.jpg");
    expect(schema.license).toBe("https://example.com/license");
  });

  test("buildBreadcrumbSchema orders breadcrumb items", () => {
    const schema = buildBreadcrumbSchema([
      { name: "Home", url: "https://example.com" },
      { name: "News", url: "https://example.com/news" },
    ]);

    expect(schema.itemListElement[1].position).toBe(2);
  });
});
