const { submitAllSearchEngines, submitIndexNow } = require("../../server/services/indexing.service");

describe("indexing.service", () => {
  test("IndexNow reports required search engine coverage when configured", async () => {
    const result = await submitIndexNow(["https://example.com/news/a"], {
      host: "example.com",
      key: "test-key",
      endpoints: ["http://127.0.0.1:9/indexnow"],
    });

    expect(result.engine).toBe("indexnow");
    expect(result.notify).toMatchObject({
      bing: true,
      yahoo: true,
      yandex: true,
      google: "indirect via sitemap and crawl signals",
    });
  });

  test("submitAllSearchEngines includes Yahoo via Bing and Google crawl signal result", async () => {
    const result = await submitAllSearchEngines(["https://example.com/news/a"], {
      google: { sitemapUrl: "https://example.com/sitemap.xml" },
      indexnow: {},
      yandex: {},
      baidu: {},
    });

    expect(result.results.yahoo.engine).toBe("yahoo");
    expect(result.results.yahoo.note).toContain("Bing IndexNow");
    expect(result.results.google.engine).toBe("google");
    expect(result.results.google.message).toContain("sitemap");
  });
});
