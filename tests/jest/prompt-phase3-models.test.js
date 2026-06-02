const Article = require("../../server/models/article.model");
const SEOImage = require("../../server/models/seoImage.model");
const SiteSettings = require("../../server/models/SiteSettings.model");

describe("MERN prompt Phase 3 model alignment", () => {
  test("Article model exposes prompt camelCase field groups", () => {
    const paths = Article.schema.paths;
    [
      "title",
      "pageTitle",
      "slug",
      "seoSlug",
      "shortSummary",
      "content",
      "contentHtml",
      "plainText",
      "excerpt",
      "category",
      "subCategory",
      "tags",
      "keywords",
      "author",
      "authorBio",
      "source",
      "publisher",
      "status",
      "featured",
      "publishedAt",
      "readingTime",
      "seoTitle",
      "metaTitle",
      "metaDescription",
      "metaKeywords",
      "focusKeyword",
      "secondaryKeywords",
      "lsiKeywords",
      "entityKeywords",
      "semanticKeywords",
      "searchIntent",
      "canonicalUrl",
      "robotsIndex",
      "robotsFollow",
      "robotsArchive",
      "robotsSnippet",
      "robotsImageindex",
      "robotsNoindex",
      "robotsNofollow",
      "ogTitle",
      "ogDescription",
      "ogImage",
      "ogType",
      "ogUrl",
      "ogSiteName",
      "ogLocale",
      "ogImageAlt",
      "twitterTitle",
      "twitterDescription",
      "twitterImage",
      "twitterCardType",
      "twitterSite",
      "twitterCreator",
      "language",
      "country",
      "region",
      "city",
      "latitude",
      "longitude",
      "timezone",
      "sitemapInclude",
      "newsSitemapInclude",
      "imageSitemapInclude",
      "priority",
      "changeFrequency",
      "lastModified",
      "indexNowSubmit",
      "schemaType",
      "schemaJson",
      "relatedArticles",
      "internalLinks",
      "externalLinks",
      "faqContent",
      "knowledgeGraphEntities",
      "topicEntities",
      "peopleAlsoAsk",
      "entityRelationships",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "facebookTitle",
      "facebookDescription",
      "linkedinTitle",
      "linkedinDescription",
      "pinterestTitle",
      "pinterestDescription",
    ].forEach((field) => expect(paths[field]).toBeTruthy());
  });

  test("Article model generates prompt defaults", async () => {
    const article = new Article({
      title: "Prompt Phase Three Article",
      seoTitle: "Prompt Phase Three SEO",
      plainText: "One two three four five six seven eight nine ten.",
    });

    await article.validate();

    expect(article.slug).toBe("prompt-phase-three-article");
    expect(article.seoSlug).toBe("prompt-phase-three-seo");
    expect(article.readingTime).toBeGreaterThanOrEqual(1);
    expect(article.lastModified).toBeInstanceOf(Date);
  });

  test("SEOImage model exposes prompt camelCase field groups and filename defaults", async () => {
    const paths = SEOImage.schema.paths;
    [
      "image_url",
      "alt_text",
      "seo_filename",
      "cloudinary_public_id",
      "exif_data",
      "iptc_data",
      "xmp_data",
    ].forEach((field) => expect(paths[field]).toBeTruthy());

    const image = new SEOImage({
      imageUrl: "https://example.com/image.jpg",
      altText: "Toyota Corolla Cross red in Dhaka",
      vehicleMake: "Toyota",
      vehicleModel: "Corolla Cross",
      vehicleYear: 2026,
      vehicleColor: "Red",
      city: "Dhaka",
    });

    await image.validate();

    expect(image.seoFilename).toBe("toyota-corolla-cross-2026-red-dhaka.jpg");
    expect(image.image_url).toBe("https://example.com/image.jpg");
    expect(image.alt_text).toBe("Toyota Corolla Cross red in Dhaka");
  });

  test("SiteSettings model exposes prompt fields", () => {
    const paths = SiteSettings.schema.paths;
    [
      "siteName",
      "siteUrl",
      "siteDescription",
      "siteLogo",
      "googleSiteVerification",
      "bingSiteVerification",
      "baiduSiteVerification",
      "yandexSiteVerification",
      "googleAnalyticsId",
      "googleTagManagerId",
      "facebookPixelId",
      "indexNowKey",
      "defaultLanguage",
      "defaultCountry",
      "defaultTimezone",
      "defaultOgType",
      "twitterSite",
      "twitterCreator",
      "organizationName",
      "organizationLogo",
      "organizationUrl",
      "robotsTxt",
      "rssEnabled",
      "atomEnabled",
    ].forEach((field) => expect(paths[field]).toBeTruthy());
  });
});
