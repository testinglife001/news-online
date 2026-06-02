const {
  buildCloudinaryContext,
  buildCloudinaryStructuredMetadata,
  buildCloudinaryTags,
  buildCloudinaryUploadOptions,
  cloudinaryMetadataService,
} = require("../../server/services/cloudinaryMetadata.service");

describe("cloudinary metadata pipeline", () => {
  const image = {
    title: "Toyota Corolla Hybrid 2026 Red Dhaka",
    description: "Hybrid sedan for SEO sync",
    caption: "Hybrid sedan in Dhaka",
    alt_text: "Toyota Corolla Hybrid in Dhaka",
    author: "Editorial Desk",
    language: "en",
    category: "car",
    vehicle_model: "Corolla Hybrid",
    vehicle_make: "Toyota",
    vehicle_year: 2026,
    city: "Dhaka",
    country: "BD",
    copyright_owner: "News Online",
    tags: ["Cars", "Auto"],
    ai_generated_tags: ["AI Tag", "Visual metadata"],
    hashtags: ["#Toyota", "#CorollaHybrid"],
    keywords: ["vehicle", "review"],
  };

  test("builds normalized tags, context, and structured metadata", () => {
    expect(buildCloudinaryTags(image)).toEqual(
      expect.arrayContaining([
        "Cars",
        "Auto",
        "AI Tag",
        "Visual metadata",
        "Toyota",
        "Corolla Hybrid",
        "vehicle",
        "review",
        "car",
        "Dhaka",
      ])
    );

    expect(buildCloudinaryContext(image)).toMatchObject({
      alt: "Toyota Corolla Hybrid in Dhaka",
      caption: "Hybrid sedan in Dhaka",
      headline: "Toyota Corolla Hybrid 2026 Red Dhaka",
      author: "Editorial Desk",
      language: "en",
      category: "car",
      vehicle_model: "Corolla Hybrid",
    });

    expect(buildCloudinaryStructuredMetadata(image)).toMatchObject({
      title: "Toyota Corolla Hybrid 2026 Red Dhaka",
      description: "Hybrid sedan for SEO sync",
      category: "car",
      brand: "Toyota",
      model: "Corolla Hybrid",
      country: "BD",
      city: "Dhaka",
      copyright_owner: "News Online",
    });
  });

  test("builds upload options without introducing empty values", () => {
    const options = buildCloudinaryUploadOptions(image, { folder: "seo-images" });
    expect(options.folder).toBe("seo-images");
    expect(options.tags).toEqual(expect.arrayContaining(["Toyota", "Corolla Hybrid", "car", "dhaka"]));
    expect(options.context.alt).toBe("Toyota Corolla Hybrid in Dhaka");
    expect(options.metadata.brand).toBe("Toyota");
  });

  test("syncAfterUpload returns cloudinary-ready metadata", async () => {
    const result = await cloudinaryMetadataService.syncAfterUpload(
      { public_id: "sample/public-id", secure_url: "https://example.com/sample.jpg" },
      image
    );

    expect(result.cloudinary_ready.tags).toEqual(expect.arrayContaining(["Toyota", "Corolla Hybrid", "dhaka"]));
    expect(result.cloudinary_ready.context.headline).toBe("Toyota Corolla Hybrid 2026 Red Dhaka");
    expect(result.cloudinary_ready.metadata.city).toBe("Dhaka");
  });
});
