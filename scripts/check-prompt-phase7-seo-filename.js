const { generateSeoFilename } = require("../server/utils/seoFilename");
const imageMetadata = require("../server/services/imageMetadata.service");

function assertEqual(actual, expected, label) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  assertEqual(
    generateSeoFilename({
      vehicleMake: "Toyota",
      vehicleModel: "Corolla Cross",
      vehicleYear: 2026,
      vehicleColor: "Red",
      city: "Dhaka",
      title: "Should Not Be Used",
    }),
    "toyota-corolla-cross-2026-red-dhaka.jpg",
    "camelCase vehicle filename"
  );

  assertEqual(
    generateSeoFilename({
      vehicle_make: "Honda",
      vehicle_model: "Civic",
      vehicle_year: 2025,
      vehicle_color: "Blue",
      city: "Chittagong",
    }),
    "honda-civic-2025-blue-chittagong.jpg",
    "snake_case vehicle filename"
  );

  assertEqual(
    generateSeoFilename({
      title: "Breaking Image: Market Update!",
      keywords: ["Economy & Finance"],
      country: "Bangladesh",
    }),
    "breaking-image-market-update-economy-finance-bangladesh.jpg",
    "fallback title keyword country filename"
  );

  const longName = generateSeoFilename({
    title: "This is an intentionally long title designed to exceed the maximum filename base length required by phase seven",
    keywords: ["search"],
    country: "Bangladesh",
  });
  assert(longName.endsWith(".jpg"), "filename must end with .jpg");
  assert(longName.replace(/\.jpg$/, "").length <= 80, "filename base must be max 80 chars");
  assert(!/[^a-z0-9-.]/.test(longName), "filename must be lowercase hyphenated with no special chars");

  assertEqual(
    imageMetadata.generateSeoFilename({
      vehicleMake: "Toyota",
      vehicleModel: "Corolla Cross",
      vehicleYear: 2026,
      vehicleColor: "Red",
      city: "Dhaka",
    }),
    "toyota-corolla-cross-2026-red-dhaka.jpg",
    "image metadata filename helper"
  );

  assertEqual(
    imageMetadata.generateSeoFilename({ title: "PNG Image", keywords: ["News"], country: "BD" }, "png"),
    "png-image-news-bd.png",
    "image metadata filename extension override"
  );

  console.log("Prompt Phase 7 SEO filename checks passed.");
} catch (error) {
  console.error("Prompt Phase 7 SEO filename check failed:", error.message);
  process.exit(1);
}
