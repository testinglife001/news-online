const fs = require("fs-extra");
const path = require("path");
const sharp = require("sharp");
const {
  buildSeoFilename,
  generateImageSeoFields,
  generateSeoImageAssets,
  generateResponsiveDerivatives,
} = require("../../server/services/imageSeo.service");
const {
  buildOptimizationPlan,
  imageOptimizationService,
} = require("../../server/services/imageOptimization.service");

describe("image optimization validation", () => {
  const fixtureDir = path.join(__dirname, "..", "tmp");
  const source = path.join(fixtureDir, "optimization-source.jpg");
  const outputDir = path.join(fixtureDir, "responsive");

  beforeAll(async () => {
    await fs.remove(fixtureDir).catch(() => undefined);
    await fs.mkdir(fixtureDir, { recursive: true });
    await sharp({ create: { width: 640, height: 360, channels: 3, background: "#b91c1c" } }).jpeg().toFile(source);
  });

  test("generates deterministic SEO filename and fields", () => {
    const image = { vehicle_make: "Toyota", vehicle_model: "Corolla Hybrid", vehicle_year: 2026, vehicle_color: "Red", city: "Dhaka", original_filename: "upload.jpg", category: "car" };
    expect(buildSeoFilename(image)).toBe("toyota-corolla-hybrid-2026-red-dhaka.jpg");
    const generated = generateImageSeoFields(image);
    expect(generated.alt_text).toContain("Toyota Corolla Hybrid");
    expect(generated.altText).toBe(generated.alt_text);
    expect(generated.seoFilename).toBe(generated.seo_filename);
    expect(generated.keywords).toEqual(expect.arrayContaining(["toyota", "corolla hybrid", "dhaka"]));
  });

  test("generates responsive WebP, AVIF, and JPG derivatives", async () => {
    const result = await generateResponsiveDerivatives(source, outputDir, { vehicle_make: "Toyota", vehicle_model: "Corolla Hybrid", vehicle_year: 2026, vehicle_color: "Red", city: "Dhaka", original_filename: "upload.jpg", category: "car" }, { sizes: [320, 640], formats: ["webp", "avif", "jpg"] });
    expect(result.derivatives).toHaveLength(6);
    expect(new Set(result.derivatives.map((item) => item.format))).toEqual(new Set(["webp", "avif", "jpg"]));
    expect(result.source.checksum_sha256).toHaveLength(64);
  });

  test("generateSeoImageAssets exposes the SEO image generation engine", async () => {
    const result = await generateSeoImageAssets(source, outputDir, { title: "Engine Image", category: "news" }, { sizes: [320] });
    expect(result.seo.seoFilename).toBe("engine-image-news.jpg");
    expect(new Set(result.derivatives.map((item) => item.format))).toEqual(new Set(["webp", "avif", "jpg"]));
  });

  test("builds an optimization plan and generates thumbnails with cloudinary payloads", async () => {
    expect(buildOptimizationPlan({ width: 640, sizes: [320, 640, 1024], formats: ["webp", "avif"] })).toHaveLength(4);

    const result = await imageOptimizationService.optimizeImageAsset(
      source,
      outputDir,
      { title: "Optimization Image", category: "news", city: "Dhaka" },
      { sizes: [320], formats: ["webp", "avif"], thumbnailOptions: { width: 160, format: "webp" } }
    );

    expect(result.seo.seoFilename).toBe("optimization-image-news-dhaka.jpg");
    expect(result.thumbnail).toBeTruthy();
    expect(result.thumbnail.file_size).toBeGreaterThan(0);
    expect(result.cloudinary.cloudinary_ready.tags).toEqual(expect.arrayContaining(["news", "dhaka"]));
  });
});
