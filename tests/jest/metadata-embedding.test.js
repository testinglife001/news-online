const fs = require("fs-extra");
const path = require("path");
const sharp = require("sharp");
const {
  buildEXIFPayload,
  buildIPTCPayload,
  buildXMPPayload,
  ImageMetadataService,
  embedAllMetadata,
  extractIPTC,
  extractXMP,
  imageMetadataService,
  mapExtractedMetadataToSeoFields,
  mergeMissingImageMetadata,
} = require("../../server/services/imageMetadata.service");

describe("EXIF/IPTC/XMP embedding correctness", () => {
  const fixtureDir = path.join(__dirname, "..", "tmp");
  const source = path.join(fixtureDir, "metadata-source.jpg");
  const output = path.join(fixtureDir, "metadata-output.jpg");
  const image = {
    title: "Metadata Title",
    headline: "Metadata Headline",
    caption: "Metadata Caption",
    description: "Metadata Description",
    alt_text: "Metadata Alt Text",
    subject: "news imagery",
    keywords: ["seo", "metadata"],
    semantic_keywords: ["search discoverability", "visual metadata"],
    search_phrases: ["metadata title photo", "seo image"],
    creator: "News Desk",
    publisher: "News Online",
    organization: "News Online",
    copyright_notice: "Copyright News Online",
    copyright_url: "https://example.com/copyright",
    license_url: "https://example.com/license",
    city: "Dhaka",
    state: "Dhaka Division",
    country: "BD",
    latitude: 23.8103,
    longitude: 90.4125,
    language: "en",
    canonical_url: "https://example.com/images/metadata-title",
    source_url: "https://example.com/source/metadata-title",
    vehicle_make: "Toyota",
    vehicle_model: "Corolla",
    vehicle_trim: "XLE",
    vehicle_year: 2026,
    vehicle_color: "Blue",
    product_name: "Camera",
    product_brand: "Canon",
    product_model: "EOS",
    sku: "SKU-123",
    gtin: "1234567890123",
    mpn: "MPN-456",
  };

  beforeAll(async () => {
    await fs.mkdir(fixtureDir, { recursive: true });
    await sharp({ create: { width: 16, height: 16, channels: 3, background: "#224466" } }).jpeg().toFile(source);
  });

  afterAll(async () => {
    await imageMetadataService.close().catch(() => undefined);
  });

  test("maps SEO fields into EXIF, IPTC, and XMP payloads", () => {
    expect(buildEXIFPayload(image).Title).toBe("Metadata Title");
    expect(buildEXIFPayload(image).ImageDescription).toBe("Metadata Caption");
    expect(buildIPTCPayload(image).ObjectName).toBe("Metadata Title");
    expect(buildIPTCPayload(image)["Province-State"]).toBe("Dhaka Division");
    expect(buildXMPPayload(image)["XMP-dc:Title"]).toBe("Metadata Title");
    expect(buildXMPPayload(image)["XMP-dc:Subject"]).toEqual(
      expect.arrayContaining([
        "seo",
        "metadata",
        "search discoverability",
        "visual metadata",
        "vehicle_make:Toyota",
        "product_name:Camera",
      ])
    );
  });

  test("maps extracted EXIF/IPTC/XMP into only missing SEO image fields", () => {
    const extracted = {
      exif: {
        gps: { Latitude: 23.8103, Longitude: 90.4125 },
        tags: {
          Artist: "Exif Author",
        },
      },
      iptc: {
        ObjectName: "Extracted Title",
        Headline: "Extracted Headline",
        "Caption-Abstract": "Extracted description",
        Keywords: ["exif", "iptc"],
        "Province-State": "Dhaka Division",
        City: "Dhaka",
        CopyrightNotice: "Extracted copyright",
      },
      xmp: {
        "XMP-dc:Subject": ["semantic_keywords:visual metadata", "search_phrases:editorial photo"],
        "XMP-xmpRights:WebStatement": "https://example.com/images/extracted-title",
        "XMP-xmpRights:UsageTerms": "Creative Commons",
      },
    };

    expect(mapExtractedMetadataToSeoFields(extracted)).toMatchObject({
      title: "Extracted Title",
      headline: "Extracted Headline",
      description: "Extracted description",
      caption: "Extracted description",
      alt_text: "Extracted description",
      keywords: ["exif", "iptc"],
      semantic_keywords: expect.arrayContaining(["visual metadata"]),
      search_phrases: expect.arrayContaining(["editorial photo"]),
      author: "Exif Author",
      copyright_owner: "Extracted copyright",
      copyright_notice: "Extracted copyright",
      copyright_url: "https://example.com/images/extracted-title",
      license: "Creative Commons",
      rights: "Creative Commons",
      city: "Dhaka",
      state: "Dhaka Division",
      latitude: 23.8103,
      longitude: 90.4125,
    });

    const merged = mergeMissingImageMetadata({ title: "Existing Title", keywords: ["existing"] }, extracted);
    expect(merged.title).toBe("Existing Title");
    expect(merged.keywords).toEqual(["existing"]);
    expect(merged.description).toBe("Extracted description");
  });

  test("embeds and reads IPTC/XMP metadata from a JPEG", async () => {
    await embedAllMetadata(source, output, image);
    const [iptc, xmp] = await Promise.all([extractIPTC(output), extractXMP(output)]);
    expect(iptc.ObjectName).toBe("Metadata Title");
    expect(Object.keys(xmp).length).toBeGreaterThan(0);
  });

  test("service class generates SEO metadata", () => {
    const seo = imageMetadataService.generateSeoMetadata({
      title: "Service Title",
      category: "news",
      city: "Dhaka",
      country: "BD",
    });

    expect(seo.seo_filename).toContain("service-title");
    expect(seo.alt_text).toContain("Service Title");
    expect(seo.altText).toBe(seo.alt_text);
  });

  test("fails clearly when EXIFTOOL_PATH points to a missing binary", async () => {
    const service = new ImageMetadataService({
      exiftool: {
        explicitPath: path.join(fixtureDir, "missing-exiftool.exe"),
      },
    });

    await expect(service.extractMetadata(source)).rejects.toThrow("EXIFTOOL_PATH was set");
    await service.close().catch(() => undefined);
  });
});
