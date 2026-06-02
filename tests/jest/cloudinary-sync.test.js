const {
  buildCloudinaryContext,
  buildCloudinaryStructuredMetadata,
  buildCloudinaryTags,
  buildCloudinaryUploadOptions,
} = require("../../server/services/cloudinary.service");

describe("Cloudinary SEO sync correctness", () => {
  const image = {
    alt_text: "Toyota Corolla Hybrid in Dhaka",
    caption: "2026 Toyota Corolla Hybrid Red - Dhaka",
    headline: "Toyota Corolla Hybrid 2026 Red Dhaka",
    author: "News Desk",
    language: "en",
    category: "car",
    product_brand: "Toyota",
    vehicle_model: "Corolla Hybrid",
    title: "Toyota Corolla Hybrid 2026 Red Dhaka",
    description: "Optimized vehicle image",
    country: "BD",
    city: "Dhaka",
    copyright_owner: "News Online",
    keywords: ["hybrid", "sedan"],
    tags: ["Toyota"],
  };

  test("builds required context and structured metadata fields", () => {
    expect(buildCloudinaryContext(image)).toMatchObject({
      alt: image.alt_text,
      caption: image.caption,
      headline: image.headline,
      author: image.author,
      language: "en",
      category: "car",
      brand: "Toyota",
      model: "Corolla Hybrid",
      vehicle_model: "Corolla Hybrid",
    });

    expect(buildCloudinaryStructuredMetadata(image)).toMatchObject({
      title: image.title,
      description: image.description,
      category: "car",
      brand: "Toyota",
      model: "Corolla Hybrid",
      country: "BD",
      city: "Dhaka",
      copyrightOwner: "News Online",
    });
  });

  test("deduplicates tags and includes upload metadata", () => {
    expect(buildCloudinaryTags(image)).toEqual(expect.arrayContaining(["Toyota", "hybrid", "sedan", "car", "Corolla Hybrid", "Dhaka", "BD"]));
    const options = buildCloudinaryUploadOptions(image, { public_id: "cars/toyota-corolla" });
    expect(options).toMatchObject({
      public_id: "cars/toyota-corolla",
      resource_type: "image",
    });
    expect(options.context.alt).toBe(image.alt_text);
    expect(options.metadata.title).toBe(image.title);
  });

  test("auto-generates SEO fields for every Cloudinary upload option build", () => {
    const options = buildCloudinaryUploadOptions({
      image_url: "https://example.com/car.jpg",
      vehicle_make: "Toyota",
      vehicle_model: "Corolla",
      category: "car",
      city: "Dhaka",
      country: "BD",
    });

    expect(options.context.alt).toContain("Toyota Corolla");
    expect(options.context.caption).toContain("Toyota Corolla");
    expect(options.context.headline).toContain("Toyota Corolla");
    expect(options.metadata.title).toContain("Toyota Corolla");
    expect(options.tags).toEqual(expect.arrayContaining(["toyota", "corolla", "car"]));
  });

  test("accepts camelCase image metadata aliases", () => {
    const options = buildCloudinaryUploadOptions({
      altText: "Camel alt",
      productBrand: "Toyota",
      vehicleModel: "Corolla",
      cloudinaryTags: "News,Toyota",
      semanticKeywords: ["hybrid"],
      copyrightOwner: "News Online",
      title: "Camel Image",
      description: "Camel description",
      country: "BD",
      city: "Dhaka",
    });

    expect(options.context.alt).toBe("Camel alt");
    expect(options.context.brand).toBe("Toyota");
    expect(options.context.model).toBe("Corolla");
    expect(options.tags).toEqual(expect.arrayContaining(["News", "Toyota", "hybrid"]));
    expect(options.metadata.copyrightOwner).toBe("News Online");
  });
});
