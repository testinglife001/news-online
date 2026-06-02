const News = require("../../server/models/News");
const Report = require("../../server/models/Report");
const Article = require("../../server/models/article.model");
const SEOImage = require("../../server/models/seoImage.model");
const { SEOContentBaseSchema } = require("../../server/models/seoContentBase.schema");

describe("content model normalization without breaking legacy fields", () => {
  test("News syncs canonical camelCase fields to deprecated legacy aliases", async () => {
    const doc = new News({
      title: "Normalized News Story",
      slug: "normalized-news-story",
      body: "News body",
      seoTitle: "Normalized SEO Title",
      metaDescription: "Normalized meta description",
      focusKeyword: "normalization",
      canonicalUrl: "https://example.com/news/normalized-news-story",
      allowIndexing: true,
      includeInSitemap: true,
    });

    await doc.validate();
    expect(doc.seo_title).toBe("Normalized SEO Title");
    expect(doc.meta_title).toBe("Normalized SEO Title");
    expect(doc.meta_description).toBe("Normalized meta description");
    expect(doc.focus_keyword).toBe("normalization");
    expect(doc.canonical_url).toBe("https://example.com/news/normalized-news-story");
    expect(doc.robots_noindex).toBe(false);
    expect(doc.normalizedSeo.seo.seoTitle).toBe("Normalized SEO Title");
    expect(doc.seoGroup.canonicalUrl).toBe("https://example.com/news/normalized-news-story");
    expect(doc.coreContent.title).toBe("Normalized News Story");
  });

  test("Report syncs legacy nested SEO fields into canonical camelCase fields", async () => {
    const doc = new Report({
      title: "Legacy Report Story",
      slug: "legacy-report-story",
      body: "Report body",
      seo: {
        metaTitle: "Legacy SEO Title",
        metaDescription: "Legacy SEO Description",
        focusKeyword: "legacy",
        canonicalUrl: "https://example.com/reports/legacy-report-story",
      },
    });

    await doc.validate();
    expect(doc.seoTitle).toBe("Legacy SEO Title");
    expect(doc.metaDescription).toBe("Legacy SEO Description");
    expect(doc.focusKeyword).toBe("legacy");
    expect(doc.canonicalUrl).toBe("https://example.com/reports/legacy-report-story");
  });

  test("Article discriminator accepts canonical SEO content fields", async () => {
    const doc = new Article({
      title: "Article Normalization",
      slug: "article-normalization",
      content: "Article body",
      seoTitle: "Article SEO",
      metaDescription: "Article meta description",
      canonicalUrl: "https://example.com/contents/article-normalization",
      allowIndexing: true,
    });

    await doc.validate();
    expect(doc.seo_title).toBe("Article SEO");
    expect(doc.meta_title).toBe("Article SEO");
    expect(doc.canonical_url).toBe("https://example.com/contents/article-normalization");
    expect(doc.robots_noindex).toBe(false);
  });

  test("SEOContentBaseSchema is exported for future models with normalized virtuals", () => {
    expect(SEOContentBaseSchema.path("seoTitle")).toBeTruthy();
    expect(SEOContentBaseSchema.virtualpath("normalizedSeo")).toBeTruthy();
    expect(SEOContentBaseSchema.virtualpath("seoGroup")).toBeTruthy();
  });

  test("SEOImage merges Phase 3 camelCase SEO and Cloudinary fields", async () => {
    const doc = new SEOImage({
      image_url: "https://example.com/image.jpg",
      altText: "Camel image alt",
      focusKeyword: "phase image",
      semanticKeywords: ["seo image"],
      objectsDetected: ["car"],
      dominantColor: "#202020",
      imageType: "photo",
      facesCount: 2,
      copyrightOwner: "News Online",
      publicId: "news/phase-image",
      secureUrl: "https://res.cloudinary.com/demo/image/upload/news/phase-image.jpg",
      assetId: "asset-123",
      context: { alt: "Camel image alt" },
      metadata: { source: "cloudinary" },
      ogTitle: "OG image",
      ogDescription: "OG description",
      twitterTitle: "Twitter image",
      allowIndexing: true,
      includeInSitemap: true,
      isPublic: true,
    });

    await doc.validate();
    expect(doc.alt_text).toBe("Camel image alt");
    expect(doc.focus_keyword).toBe("phase image");
    expect(doc.semantic_keywords).toEqual(["seo image"]);
    expect(doc.objects_detected).toEqual(["car"]);
    expect(doc.dominant_color).toBe("#202020");
    expect(doc.image_type).toBe("photo");
    expect(doc.faces_count).toBe(2);
    expect(doc.copyright_owner).toBe("News Online");
    expect(doc.cloudinary_public_id).toBe("news/phase-image");
    expect(doc.cloudinary_secure_url).toBe("https://res.cloudinary.com/demo/image/upload/news/phase-image.jpg");
    expect(doc.cloudinary_asset_id).toBe("asset-123");
    expect(doc.cloudinary_context).toEqual({ alt: "Camel image alt" });
    expect(doc.cloudinary_metadata).toEqual({ source: "cloudinary" });
    expect(doc.og_title).toBe("OG image");
    expect(doc.og_description).toBe("OG description");
    expect(doc.twitter_title).toBe("Twitter image");
    expect(doc.allow_indexing).toBe(true);
    expect(doc.include_in_sitemap).toBe(true);
    expect(doc.is_public).toBe(true);
  });
});
