const { normalizedPatch } = require("../../server/scripts/migrate-seo-fields");
const { imagePatch, normalizeEmbeddedImages } = require("../../server/scripts/normalize-images");

describe("Phase 10 migration strategy", () => {
  test("maps legacy SEO fields to new fields without overwriting existing values", () => {
    const patch = normalizedPatch(
      {
        title: "Legacy News Title",
        slug: "legacy-news-title",
        seoTitle: "Existing SEO Title",
        seo: {
          metaTitle: "Legacy Meta Title",
          metaDescription: "Legacy meta description",
          focusKeyword: "legacy keyword",
          canonicalUrl: "https://legacy.example.com/news/legacy-news-title",
          ogImage: "https://cdn.example.com/legacy.jpg",
        },
        meta_keywords: ["news"],
        status: "published",
      },
      "NewsArticle",
      { siteUrl: "https://example.com", contentType: "news" }
    );

    expect(patch.seoTitle).toBeUndefined();
    expect(patch.metaDescription).toBe("Legacy meta description");
    expect(patch.focusKeyword).toBe("legacy keyword");
    expect(patch.canonicalUrl).toBe("https://legacy.example.com/news/legacy-news-title");
    expect(patch.ogImage).toBe("https://cdn.example.com/legacy.jpg");
    expect(patch.schemaType).toBe("NewsArticle");
    expect(patch.isIndexed).toBe(true);
  });

  test("fills canonical URLs when missing", () => {
    const patch = normalizedPatch(
      { title: "Canonical Story", slug: "canonical-story", status: "published" },
      "Article",
      { siteUrl: "https://example.com", contentType: "contents" }
    );

    expect(patch.canonicalUrl).toBe("https://example.com/contents/canonical-story");
    expect(patch.canonical_url).toBe("https://example.com/contents/canonical-story");
  });

  test("normalizes standalone SEO image fields without replacing existing alt text", () => {
    const patch = imagePatch({
      title: "Existing Image",
      alt_text: "Existing alt",
      vehicle_make: "Toyota",
      vehicle_model: "Corolla",
      city: "Dhaka",
      image_url: "https://example.com/image.jpg",
      publicId: "cars/toyota",
    });

    expect(patch.alt_text).toBeUndefined();
    expect(patch.seo_filename).toBe("toyota-corolla-dhaka.jpg");
    expect(patch.cloudinary_public_id).toBe("cars/toyota");
    expect(patch.altText).toBeUndefined();
  });

  test("normalizes embedded hero and inline images", () => {
    const patch = normalizeEmbeddedImages({
      heroImage: {
        image_url: "https://example.com/hero.jpg",
        vehicle_make: "Toyota",
        vehicle_model: "Corolla",
      },
      inlineImages: [
        {
          image_url: "https://example.com/inline.jpg",
          category: "market",
          city: "Dhaka",
        },
      ],
    });

    expect(patch.heroImage.seo_filename).toBe("toyota-corolla.jpg");
    expect(patch.inlineImages[0].seo_filename).toBe("market-dhaka.jpg");
  });
});
