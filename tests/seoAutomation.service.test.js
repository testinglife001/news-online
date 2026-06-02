const {
  buildSeoFilename,
  generateImageSeoFields,
  buildRobotsDirectives,
} = require("../server/services/seoAutomation.service");

describe("seoAutomation.service", () => {
  test("buildSeoFilename creates searchable image filenames", () => {
    expect(
      buildSeoFilename({
        vehicle_make: "Toyota",
        vehicle_model: "Corolla Hybrid",
        vehicle_year: 2026,
        vehicle_color: "Red",
        city: "Dhaka",
      })
    ).toBe("toyota-corolla-hybrid-2026-red-dhaka.jpg");
  });

  test("generateImageSeoFields derives alt text and keywords", () => {
    const seo = generateImageSeoFields({
      vehicle_year: 2026,
      vehicle_make: "Toyota",
      vehicle_model: "Corolla",
      city: "Dhaka",
      category: "Automotive",
    });

    expect(seo.title).toBe("2026 Toyota Corolla Dhaka");
    expect(seo.alt_text).toContain("2026 Toyota Corolla Dhaka");
    expect(seo.keywords).toEqual(expect.arrayContaining(["toyota", "corolla", "automotive", "dhaka"]));
  });

  test("buildRobotsDirectives maps indexing flags", () => {
    expect(buildRobotsDirectives({ robots_index: false, robots_follow: true, robots_archive: false })).toBe(
      "noindex, follow, noarchive"
    );
  });
});
