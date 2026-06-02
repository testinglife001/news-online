const { buildSitemap, buildRobotsTxt, buildRssFeed } = require("../server/services/sitemap.service");

describe("sitemap.service", () => {
  test("buildSitemap includes image metadata", () => {
    const xml = buildSitemap([
      {
        loc: "https://example.com/article",
        images: [{
          loc: "https://example.com/image.jpg",
          title: "Image Title",
          caption: "Caption",
          geo_location: "Dhaka, BD",
          license: "https://example.com/license",
        }],
      },
    ]);

    expect(xml).toContain("<image:image>");
    expect(xml).toContain("<image:title>Image Title</image:title>");
    expect(xml).toContain("<image:geo_location>Dhaka, BD</image:geo_location>");
    expect(xml).toContain("<image:license>https://example.com/license</image:license>");
  });

  test("buildRobotsTxt includes sitemap index", () => {
    const robots = buildRobotsTxt({ siteUrl: "https://example.com", sitemapUrls: ["/sitemap-index.xml"] });
    expect(robots).toContain("Sitemap: https://example.com/sitemap-index.xml");
  });

  test("buildRssFeed escapes content", () => {
    const rss = buildRssFeed({
      title: "News & Reports",
      siteUrl: "https://example.com",
      items: [{ title: "A < B", url: "https://example.com/a", published_at: new Date("2026-01-01") }],
    });

    expect(rss).toContain("News &amp; Reports");
    expect(rss).toContain("A &lt; B");
  });
});
