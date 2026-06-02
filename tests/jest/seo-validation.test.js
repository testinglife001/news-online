const { contentValidationSchema } = require("../../server/validations/content.validation");
const { validateSEOImage } = require("../../server/validations/seoImage.validation");
const { mergeLegacySeo } = require("../../server/utils/seoPayload");

describe("SEO field validation", () => {
  test("accepts valid content SEO fields and canonical URL", () => {
    const { error, value } = contentValidationSchema.validate({
      title: "A production ready article title",
      slug: "production-ready-article-title",
      content: "Article body",
      meta_description: "A concise description for search engines.",
      canonical_url: "https://example.com/news/production-ready-article-title",
      robots_index: true,
      robots_noindex: false,
      related_articles: ["507f1f77bcf86cd799439011"],
    });

    expect(error).toBeUndefined();
    expect(value.canonical_url).toBe("https://example.com/news/production-ready-article-title");
  });

  test("accepts canonical camelCase SEO fields", () => {
    const { error, value } = contentValidationSchema.validate({
      title: "Camel case normalized article",
      slug: "camel-case-normalized-article",
      content: "Article body",
      seoTitle: "Camel SEO title",
      metaDescription: "Camel metadata description for search engines.",
      metaKeywords: ["seo", "migration"],
      focusKeyword: "migration",
      canonicalUrl: "https://example.com/news/camel-case-normalized-article",
      ogTitle: "OG title",
      ogImage: "https://example.com/image.jpg",
      allowIndexing: true,
      includeInSitemap: true,
      schemaType: "NewsArticle",
    });

    expect(error).toBeUndefined();
    expect(value.seoTitle).toBe("Camel SEO title");
    expect(value.canonicalUrl).toBe("https://example.com/news/camel-case-normalized-article");
  });

  test("rejects invalid canonical URL and overlong image alt text", () => {
    const content = contentValidationSchema.validate({
      title: "Invalid canonical sample",
      slug: "invalid-canonical-sample",
      content: "Body",
      canonical_url: "ftp://example.com/news/a",
    });
    expect(content.error).toBeTruthy();

    const image = validateSEOImage({
      image_url: "https://example.com/image.jpg",
      alt_text: "x".repeat(181),
    });
    expect(image.error.details[0].message).toContain("alt_text");
  });

  test("maps legacy SEO object into flat production SEO fields", () => {
    const payload = mergeLegacySeo({
      seo: {
        metaTitle: "Legacy title",
        metaDescription: "Legacy description",
        focusKeyword: "search",
        canonicalUrl: "https://example.com/canonical",
        ogTitle: "Legacy OG title",
        twitterTitle: "Legacy Twitter title",
        imageTitle: "Legacy image title",
        imageAlt: "Legacy image alt",
        copyrightOwner: "News Online",
        licenseUrl: "https://example.com/license",
        includeInSitemap: false,
        allowIndexing: false,
      },
    });

    expect(payload).toMatchObject({
      seoTitle: "Legacy title",
      meta_title: "Legacy title",
      metaDescription: "Legacy description",
      meta_description: "Legacy description",
      focusKeyword: "search",
      focus_keyword: "search",
      canonicalUrl: "https://example.com/canonical",
      canonical_url: "https://example.com/canonical",
      ogTitle: "Legacy OG title",
      twitterTitle: "Legacy Twitter title",
      imageTitle: "Legacy image title",
      imageAlt: "Legacy image alt",
      copyrightOwner: "News Online",
      licenseUrl: "https://example.com/license",
      includeInSitemap: false,
      allowIndexing: false,
    });
  });
});
