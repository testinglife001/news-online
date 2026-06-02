const fs = require("fs-extra");
const path = require("path");

const sharp = require("sharp");
const slugifyPackage = require("slugify");
const vendoredExifTool = require("exiftool-vendored");
const { ExifTool, exiftoolPath: resolveVendoredExiftoolPath } = vendoredExifTool;
const exifReader = require("exifreader");
const METADATA_CONFIG = require("../config/metadata.config");
const { generateImageSeoFields } = require("./imageSeo.service");
const { logger: defaultLogger } = require("../utils/logger");
const { generateSeoFilename: generatePromptSeoFilename } = require("../utils/seoFilename");

// The package export creates a singleton ExifTool instance with its own timer.
// We do not use that singleton because this service manages its own lifecycle.
if (vendoredExifTool.exiftool && typeof vendoredExifTool.exiftool.end === "function") {
  vendoredExifTool.exiftool.end().catch(() => undefined);
}

function compactObject(input = {}) {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined && value !== null && value !== "")
  );
}

function flattenValues(values = []) {
  return values.flatMap((value) => {
    if (Array.isArray(value)) return flattenValues(value);
    if (value === undefined || value === null || value === "") return [];
    return [value];
  });
}

function normalizeString(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function arrayValue(value) {
  const items = flattenValues([value]).map((item) => normalizeString(item)).filter(Boolean);
  return items.length ? items : undefined;
}

function uniqueValues(values = []) {
  const seen = new Set();
  const result = [];
  for (const value of flattenValues(values).map((item) => normalizeString(item)).filter(Boolean)) {
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }
  return result;
}

function firstValue(...values) {
  for (const value of values) {
    if (Array.isArray(value)) {
      const nested = firstValue(...value);
      if (nested !== undefined) return nested;
    } else if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }
  return undefined;
}

function keywordValue(...values) {
  const items = flattenValues(values)
    .flatMap((value) => String(value).split(/[;,|]/g))
    .map((item) => normalizeString(item))
    .filter((item) => item && !parseStructuredToken(item));
  const unique = uniqueValues(items);
  return unique.length ? unique : undefined;
}

function structuredFieldTokens(image = {}) {
  const fields = [
    ["vehicle_make", image.vehicle_make],
    ["vehicle_model", image.vehicle_model],
    ["vehicle_trim", image.vehicle_trim],
    ["vehicle_year", image.vehicle_year],
    ["vehicle_color", image.vehicle_color],
    ["product_name", image.product_name],
    ["product_brand", image.product_brand],
    ["product_model", image.product_model],
    ["sku", image.sku],
    ["gtin", image.gtin],
    ["mpn", image.mpn],
    ["copyright_url", image.copyright_url],
    ["canonical_url", image.canonical_url],
    ["source_url", image.source_url || image.landing_page_url],
  ];

  return uniqueValues(
    fields
      .filter(([, value]) => value !== undefined && value !== null && value !== "")
      .map(([key, value]) => `${key}:${normalizeString(value)}`)
  );
}

function parseStructuredToken(value) {
  const text = normalizeString(value);
  const match = text.match(/^([a-z_][a-z0-9_]*?)\s*[:=]\s*(.+)$/i);
  if (!match) return null;
  return { key: match[1].toLowerCase(), value: match[2].trim() };
}

function structuredFieldMapFromValues(values = []) {
  return flattenValues(values).reduce((acc, value) => {
    const parsed = parseStructuredToken(value);
    if (!parsed) return acc;
    if (acc[parsed.key] === undefined || acc[parsed.key] === null || acc[parsed.key] === "") {
      acc[parsed.key] = parsed.value;
    }
    return acc;
  }, {});
}

function numberValue(...values) {
  const raw = firstValue(...values);
  if (raw === undefined) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

function assertImagePath(imagePath) {
  if (!imagePath || typeof imagePath !== "string") {
    throw new TypeError("imagePath is required and must be a string");
  }
  return imagePath;
}

function normalizeBinaryPath(filePath) {
  return filePath ? path.resolve(String(filePath)) : "";
}

function metadataCopyPath(imagePath) {
  const ext = path.extname(imagePath) || ".jpg";
  const basename = path.basename(imagePath, ext);
  return path.join(path.dirname(imagePath), `${basename}.metadata${ext}`);
}

async function resolveExiftoolBinaryPath(config = {}, log = defaultLogger) {
  const explicitPath = normalizeBinaryPath(config.exiftool?.explicitPath || process.env.EXIFTOOL_PATH);
  if (explicitPath) {
    const exists = await fs.pathExists(explicitPath).catch(() => false);
    if (exists) return explicitPath;
    throw new Error(`EXIFTOOL_PATH was set but the file does not exist: ${explicitPath}`);
  }

  try {
    return await resolveVendoredExiftoolPath(log);
  } catch (error) {
    throw new Error(
      `Unable to locate ExifTool. Set EXIFTOOL_PATH to a valid exiftool.exe or install the vendored binary. Original error: ${error.message}`
    );
  }
}

async function createExifToolInstance(config = {}, log = defaultLogger) {
  const exiftoolPath = await resolveExiftoolBinaryPath(config, log);
  return new ExifTool({
    exiftoolPath,
    taskTimeoutMillis: config.exiftool?.taskTimeoutMillis,
  });
}

class ImageMetadataService {
  constructor(options = {}) {
    this.config = {
      ...METADATA_CONFIG,
      ...options,
      exiftool: {
        ...METADATA_CONFIG.exiftool,
        ...(options.exiftool || {}),
      },
    };
    this.log = options.logger || defaultLogger.child("ImageMetadataService");
    this.toolPromise = createExifToolInstance(this.config, this.log).catch((error) => {
      this.initError = error;
      throw error;
    });
    this.closed = false;
    this.ready = this.toolPromise.then(
      () => true,
      () => false
    );
  }

  async getTool() {
    if (this.closed) throw new Error("ImageMetadataService has been closed");
    if (this.initError) throw this.initError;
    return this.toolPromise;
  }

  async readWithExifTool(imagePath) {
    assertImagePath(imagePath);
    const tool = await this.getTool();
    return tool.read(imagePath);
  }

  async extractEXIF(imagePath) {
    assertImagePath(imagePath);
    const tool = await this.getTool();
    const [readerTags, sharpMetadata, exifToolTags] = await Promise.all([
      exifReader.load(imagePath, { expanded: true }).catch(() => ({})),
      sharp(imagePath).metadata().catch(() => ({})),
      tool.read(imagePath).catch((error) => {
        this.log.warn("exiftool read failed", { imagePath, error });
        return {};
      }),
    ]);

    return {
      file: {
        path: imagePath,
        filename: path.basename(imagePath),
        format: sharpMetadata.format,
        mime_type: sharpMetadata.format ? `image/${sharpMetadata.format}` : undefined,
        width: sharpMetadata.width,
        height: sharpMetadata.height,
        size: sharpMetadata.size,
      },
      exif: readerTags.exif || {},
      gps: readerTags.gps || {},
      tags: exifToolTags,
    };
  }

  async extractIPTC(imagePath) {
    assertImagePath(imagePath);
    const tool = await this.getTool();
    const tags = await tool.read(imagePath).catch((error) => {
      this.log.warn("iptc extraction failed", { imagePath, error });
      return {};
    });
    const keys = [
      "ObjectName",
      "Headline",
      "Caption-Abstract",
      "Keywords",
      "By-line",
      "Credit",
      "Source",
      "CopyrightNotice",
      "Country-PrimaryLocationName",
      "Province-State",
      "City",
    ];
    return Object.fromEntries(keys.filter((key) => tags[key] !== undefined).map((key) => [key, tags[key]]));
  }

  async extractXMP(imagePath) {
    assertImagePath(imagePath);
    const tool = await this.getTool();
    const tags = await tool.read(imagePath).catch((error) => {
      this.log.warn("xmp extraction failed", { imagePath, error });
      return {};
    });
    const prefixes = [
      "XMP",
      "Title",
      "Description",
      "Subject",
      "Creator",
      "Publisher",
      "Rights",
      "UsageTerms",
      "WebStatement",
      "Country",
      "State",
      "City",
      "Label",
    ];
    return Object.fromEntries(
      Object.entries(tags).filter(([key]) => prefixes.some((prefix) => key.startsWith(prefix) || key.includes(prefix)))
    );
  }

  async extractMetadata(imagePath) {
    assertImagePath(imagePath);
    const [exif, iptc, xmp] = await Promise.all([this.extractEXIF(imagePath), this.extractIPTC(imagePath), this.extractXMP(imagePath)]);
    const raw = exif.tags || {};
    return {
      file: exif.file,
      exif: this.extractEXIFFields(raw),
      gps: exif.gps,
      iptc: this.extractIPTCFields(raw),
      xmp: this.extractXMPFields(raw),
      raw,
      legacy: {
        exif: exif.exif,
        iptc,
        xmp,
      },
      seo: this.generateSeoMetadata({ exif, iptc, xmp }),
    };
  }

  extractEXIFFields(tags = {}) {
    return extractEXIFFields(tags);
  }

  extractIPTCFields(tags = {}) {
    return extractIPTCFields(tags);
  }

  extractXMPFields(tags = {}) {
    return extractXMPFields(tags);
  }

  async writeMetadata(imagePath, payload, outputPath, extraArgs = ["-overwrite_original"]) {
    assertImagePath(imagePath);
    const target = outputPath || metadataCopyPath(imagePath);
    const tool = await this.getTool();
    await fs.ensureDir(path.dirname(target));
    await fs.copyFile(imagePath, target);

    try {
      await tool.write(target, payload, extraArgs);
      return { filePath: target, metadata: payload };
    } catch (error) {
      this.log.error("metadata write failed", { imagePath: target, error });
      throw error;
    }
  }

  async embedEXIF(imagePath, metadata = {}, outputPath) {
    return this.writeMetadata(imagePath, buildEXIFPayload(metadata), outputPath);
  }

  async embedIPTC(imagePath, metadata = {}, outputPath) {
    return this.writeMetadata(imagePath, buildIPTCPayload(metadata), outputPath);
  }

  async embedXMP(imagePath, metadata = {}, outputPath) {
    return this.writeMetadata(imagePath, buildXMPPayload(metadata), outputPath);
  }

  async embedMetadata(imagePath, metadata = {}, outputPath) {
    const payload = this.buildExifToolTags(metadata);
    return this.writeMetadata(imagePath, payload, outputPath);
  }

  buildExifToolTags(metadata = {}) {
    return buildExifToolTags(metadata);
  }

  async removeMetadata(imagePath, outputPath) {
    return this.writeMetadata(imagePath, { all: "" }, outputPath);
  }

  generateSeoMetadata(data = {}) {
    const title = firstValue(data.title, [data.vehicleMake, data.vehicleModel].filter(Boolean).join(" "), data.vehicle_make);
    const description = firstValue(data.description, data.caption, data.shortDescription, data.short_description);
    const keywords = uniqueValues([
      ...(data.keywords || []),
      ...(data.tags || []),
      data.vehicleMake,
      data.vehicle_make,
    ]);
    const copyrightOwner = firstValue(data.copyrightOwner, data.copyright_owner);
    const generated = compactObject({
      title,
      description,
      keywords,
      author: firstValue(data.author, data.creator, data.organization),
      copyright: firstValue(data.copyright, data.copyrightNotice, data.copyright_notice, copyrightOwner ? `Copyright ${new Date().getFullYear()} ${copyrightOwner}` : undefined),
      copyrightNotice: firstValue(data.copyrightNotice, data.copyright_notice),
      copyrightUrl: firstValue(data.copyrightUrl, data.copyright_url),
      city: data.city,
      country: data.country,
      state: data.state || data.region,
      latitude: firstValue(data.latitude, data.gps_latitude),
      longitude: firstValue(data.longitude, data.gps_longitude),
      language: data.language || "en",
      canonicalUrl: firstValue(data.canonicalUrl, data.canonical_url, data.landingPageUrl, data.landing_page_url),
      headline: firstValue(data.headline, title),
      caption: data.caption,
      rights: firstValue(data.rights, data.rightsUsageTerms, data.rights_usage_terms),
    });
    console.log("[IMAGE_METADATA][generateSeoMetadata]", generated.title || "");
    return generated;
  }

  generateSeoFilename(data = {}, ext = "jpg") {
    return generateSeoFilename(data, ext);
  }

  async optimizeImage(inputPath, outputDir, basename) {
    return optimizeImage(inputPath, outputDir, basename);
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    const tool = await this.toolPromise.catch(() => null);
    if (tool) {
      await tool.end().catch(() => undefined);
    }
  }
}

function extractEXIFFields(tags = {}) {
  return compactObject({
    title: firstValue(tags.Title, tags.ObjectName, tags.ImageDescription),
    description: firstValue(tags.ImageDescription, tags.Description),
    author: firstValue(tags.Artist, tags.Creator, tags["By-line"], tags.ByLine),
    copyright: firstValue(tags.Copyright, tags.CopyrightNotice),
    camera_make: tags.Make,
    camera_model: tags.Model,
    lens_model: tags.LensModel,
    iso: tags.ISO,
    aperture: firstValue(tags.Aperture, tags.FNumber),
    shutter_speed: firstValue(tags.ShutterSpeedValue, tags.ExposureTime),
    focal_length: tags.FocalLength,
    gps_latitude: tags.GPSLatitude,
    gps_longitude: tags.GPSLongitude,
    capture_date: firstValue(tags.DateTimeOriginal, tags.CreateDate),
    color_space: tags.ColorSpace,
  });
}

function extractIPTCFields(tags = {}) {
  return compactObject({
    headline: tags.Headline,
    caption: firstValue(tags["Caption-Abstract"], tags.Caption, tags.Description),
    keywords: keywordValue(tags.Keywords) || [],
    city: tags.City,
    country: firstValue(tags.Country, tags["Country-PrimaryLocationName"]),
    credit: tags.Credit,
    copyright: tags.CopyrightNotice,
    author: firstValue(tags["By-line"], tags.ByLine, tags.Creator),
    category: tags.Category,
  });
}

function extractXMPFields(tags = {}) {
  return compactObject({
    title: firstValue(tags["XMP-dc:Title"], tags.Title),
    description: firstValue(tags["XMP-dc:Description"], tags.Description),
    subject: keywordValue(tags["XMP-dc:Subject"], tags.Subject) || [],
    creator: firstValue(tags["XMP-dc:Creator"], tags.Creator),
    rights: firstValue(tags["XMP-dc:Rights"], tags.Rights),
    canonical_url: firstValue(tags["XMP-xmpRights:WebStatement"], tags.WebStatement),
    usage_terms: firstValue(tags["XMP-xmpRights:UsageTerms"], tags.UsageTerms),
  });
}

function buildExifToolTags(metadata = {}) {
  const meta = mapSeoImageToMetadata(metadata);
  const keywords = uniqueValues([meta.keywords, metadata.keywords, metadata.tags]);
  const subject = uniqueValues([metadata.subject, meta.semantic_keywords, keywords]);

  return compactObject({
    ObjectName: meta.title,
    Title: meta.title,
    ImageDescription: firstValue(meta.description, meta.caption),
    Artist: firstValue(meta.author, meta.creator),
    Copyright: firstValue(meta.copyright, metadata.copyright_notice, meta.rights),
    Headline: meta.headline,
    "Caption-Abstract": firstValue(meta.caption, meta.description),
    Keywords: keywords.length ? keywords : undefined,
    City: meta.city,
    "Country-PrimaryLocationName": meta.country,
    GPSLatitude: meta.latitude,
    GPSLongitude: meta.longitude,
    GPSLatitudeRef: meta.latitude == null ? undefined : Number(meta.latitude) < 0 ? "S" : "N",
    GPSLongitudeRef: meta.longitude == null ? undefined : Number(meta.longitude) < 0 ? "W" : "E",
    "XMP-dc:Title": meta.title,
    "XMP-dc:Description": firstValue(meta.description, meta.caption),
    "XMP-dc:Subject": subject.length ? subject : undefined,
    "XMP-dc:Creator": arrayValue(firstValue(meta.creator, meta.author)),
    "XMP-dc:Rights": firstValue(meta.rights, meta.copyright),
    "XMP-xmpRights:WebStatement": firstValue(meta.canonical_url, meta.source_url),
    "XMP-xmpRights:UsageTerms": firstValue(meta.license, meta.rights),
  });
}

function generateSeoFilename(data = {}, ext = "jpg") {
  const extension = String(ext || "jpg").replace(/^\./, "").toLowerCase() || "jpg";
  const filename = generatePromptSeoFilename(data);
  return extension === "jpg" ? filename : filename.replace(/\.jpg$/i, `.${extension}`);
}

async function optimizeImage(inputPath, outputDir, basename) {
  assertImagePath(inputPath);
  if (!outputDir) throw new TypeError("outputDir is required");

  await fs.ensureDir(outputDir);
  const source = sharp(inputPath).rotate();
  const sourceMetadata = await source.metadata();
  const resolvedBase = slugifyPackage(
    basename || path.basename(inputPath, path.extname(inputPath)) || "seo-image",
    { lower: true, strict: true, trim: true }
  ) || "seo-image";

  const writeDerivative = async (key, filename, pipeline) => {
    const filePath = path.join(outputDir, filename);
    const result = await pipeline.toFile(filePath);
    return { key, file_path: filePath, ...result };
  };

  const results = {
    source: {
      width: sourceMetadata.width,
      height: sourceMetadata.height,
      format: sourceMetadata.format,
    },
  };

  results.webp = await writeDerivative(
    "webp",
    `${resolvedBase}.webp`,
    sharp(inputPath).rotate().webp({ quality: 82, effort: 5 })
  );
  results.avif = await writeDerivative(
    "avif",
    `${resolvedBase}.avif`,
    sharp(inputPath).rotate().avif({ quality: 70, effort: 6 })
  );
  results.thumb = await writeDerivative(
    "thumb",
    `${resolvedBase}-thumb.jpg`,
    sharp(inputPath).rotate().resize(400, 300, { fit: "cover" }).jpeg({ quality: 82, mozjpeg: true })
  );
  results.lg = await writeDerivative(
    "lg",
    `${resolvedBase}-lg.jpg`,
    sharp(inputPath).rotate().resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 86, mozjpeg: true })
  );

  return results;
}

function mapSeoImageToMetadata(image = {}) {
  const keywords = keywordValue(image.keywords, image.tags);
  const semanticKeywords = keywordValue(image.semantic_keywords, image.keywords, image.tags);
  const searchPhrases = uniqueValues([
    ...(keywordValue(image.search_phrases) || []),
    ...(image.title ? [image.title] : []),
    ...(image.headline ? [image.headline] : []),
    ...(image.caption ? [image.caption] : []),
  ]);
  const copyright = firstValue(image.copyright, image.copyright_notice, image.copyright_owner);
  const rights = firstValue(image.rights, image.license, image.rights_usage_terms, copyright);
  const license = firstValue(image.license, image.license_url, image.license_name, image.rights_usage_terms);

  return compactObject({
    title: firstValue(image.title, image.product_name, image.vehicle_make, image.focus_keyword),
    headline: firstValue(image.headline, image.title, image.product_name),
    description: firstValue(image.description, image.caption, image.short_description, image.alt_text),
    caption: firstValue(image.caption, image.description, image.alt_text),
    alt_text: firstValue(image.alt_text, image.caption, image.description, image.title),
    subject: firstValue(image.subject, image.topic, image.category, image.focus_keyword),
    keywords,
    semantic_keywords: semanticKeywords,
    search_phrases: searchPhrases,
    author: firstValue(image.author, image.creator),
    creator: firstValue(image.creator, image.author),
    publisher: firstValue(image.publisher, image.organization, image.brand),
    organization: firstValue(image.organization, image.publisher, image.brand),
    copyright,
    copyright_owner: firstValue(image.copyright_owner, image.copyright_notice, image.copyright),
    copyright_url: firstValue(image.copyright_url, image.canonical_url, image.source_url),
    license,
    rights,
    country: image.country,
    state: image.state || image.province || image.region,
    city: image.city || image.locality,
    latitude: image.latitude,
    longitude: image.longitude,
    language: image.language,
    canonical_url: image.canonical_url,
    source_url: image.source_url || image.landing_page_url,
    vehicle_make: image.vehicle_make,
    vehicle_model: image.vehicle_model,
    vehicle_trim: image.vehicle_trim,
    vehicle_year: image.vehicle_year,
    vehicle_color: image.vehicle_color,
    product_name: image.product_name,
    product_brand: image.product_brand,
    product_model: image.product_model,
    sku: image.sku,
    gtin: image.gtin,
    mpn: image.mpn,
  });
}

function buildEXIFPayload(image = {}) {
  const meta = mapSeoImageToMetadata(image);
  const subjectTokens = uniqueValues([...(meta.keywords || []), ...(meta.semantic_keywords || []), ...(meta.search_phrases || []), ...structuredFieldTokens(meta)]);
  return compactObject({
    Title: meta.title,
    Description: meta.description || meta.caption,
    ImageDescription: meta.caption || meta.description || meta.title,
    Artist: meta.author || meta.creator,
    Copyright: meta.copyright || meta.rights,
    XPTitle: meta.title,
    XPSubject: meta.subject,
    XPAuthor: meta.author || meta.creator,
    XPKeywords: subjectTokens.join("; "),
    XPComment: meta.caption || meta.description || meta.alt_text,
    GPSLatitude: meta.latitude,
    GPSLongitude: meta.longitude,
    GPSLatitudeRef: meta.latitude == null ? undefined : Number(meta.latitude) < 0 ? "S" : "N",
    GPSLongitudeRef: meta.longitude == null ? undefined : Number(meta.longitude) < 0 ? "W" : "E",
  });
}

function buildIPTCPayload(image = {}) {
  const meta = mapSeoImageToMetadata(image);
  const keywords = uniqueValues([...(meta.keywords || []), ...(meta.semantic_keywords || []), ...(meta.search_phrases || [])]);
  return compactObject({
    ObjectName: meta.title,
    Headline: meta.headline,
    "Caption-Abstract": meta.description || meta.caption || meta.alt_text,
    Keywords: keywords,
    "By-line": meta.creator || meta.author,
    Credit: meta.publisher || meta.organization,
    Source: meta.source_url,
    CopyrightNotice: meta.copyright || meta.rights,
    "Country-PrimaryLocationName": meta.country,
    "Province-State": meta.state,
    City: meta.city,
  });
}

function buildXMPPayload(image = {}) {
  const meta = mapSeoImageToMetadata(image);
  const subject = uniqueValues([...(meta.keywords || []), ...(meta.semantic_keywords || []), ...(meta.search_phrases || []), ...structuredFieldTokens(meta)]);
  return compactObject({
    "XMP-dc:Title": meta.title,
    "XMP-photoshop:Headline": meta.headline,
    "XMP-dc:Description": meta.description || meta.caption,
    "XMP-photoshop:CaptionWriter": meta.author || meta.creator,
    "XMP-dc:Subject": subject,
    "XMP-dc:Creator": arrayValue(meta.creator || meta.author),
    "XMP-dc:Publisher": meta.publisher,
    "XMP-dc:Rights": meta.rights || meta.copyright,
    "XMP-xmpRights:UsageTerms": meta.license || meta.rights,
    "XMP-xmpRights:WebStatement": meta.canonical_url || meta.source_url,
    "XMP-xmpRights:Owner": meta.copyright_owner || meta.copyright,
    "XMP-iptcCore:CountryCode": meta.country,
    "XMP-photoshop:Country": meta.country,
    "XMP-photoshop:State": meta.state,
    "XMP-photoshop:City": meta.city,
    "XMP-dc:Language": meta.language,
    "XMP-iptcExt:DigitalSourceType": meta.source_url,
  });
}

async function readWithExifTool(filePath) {
  const tool = await createExifToolInstance(METADATA_CONFIG, defaultLogger.child("ImageMetadataService"));
  try {
    return await tool.read(filePath);
  } finally {
    await tool.end();
  }
}

async function extractEXIF(filePath) {
  const [readerTags, sharpMetadata, exifToolTags] = await Promise.all([
    exifReader.load(filePath, { expanded: true }).catch(() => ({})),
    sharp(filePath).metadata().catch(() => ({})),
    readWithExifTool(filePath),
  ]);

  return {
    file: {
      path: filePath,
      filename: path.basename(filePath),
      format: sharpMetadata.format,
      mime_type: sharpMetadata.format ? `image/${sharpMetadata.format}` : undefined,
      width: sharpMetadata.width,
      height: sharpMetadata.height,
      size: sharpMetadata.size,
    },
    exif: readerTags.exif || {},
    gps: readerTags.gps || {},
    tags: exifToolTags,
  };
}

async function extractImageMetadata(filePath) {
  const [exif, iptc, xmp] = await Promise.all([extractEXIF(filePath), extractIPTC(filePath), extractXMP(filePath)]);
  return { exif, iptc, xmp };
}

async function extractIPTC(filePath) {
  const tags = await readWithExifTool(filePath);
  const keys = [
    "ObjectName",
    "Headline",
    "Caption-Abstract",
    "Keywords",
    "By-line",
    "Credit",
    "Source",
    "CopyrightNotice",
    "Country-PrimaryLocationName",
    "City",
  ];
  return Object.fromEntries(keys.filter((key) => tags[key] !== undefined).map((key) => [key, tags[key]]));
}

async function extractXMP(filePath) {
  const tags = await readWithExifTool(filePath);
  const prefixes = ["XMP", "Title", "Description", "Subject", "Creator", "Publisher", "Rights", "UsageTerms", "WebStatement"];
  return Object.fromEntries(
    Object.entries(tags).filter(([key]) => prefixes.some((prefix) => key.startsWith(prefix) || key.includes(prefix)))
  );
}

function mapExtractedMetadataToSeoFields(extracted = {}) {
  const tags = extracted.exif?.tags || {};
  const exif = extracted.exif?.exif || {};
  const gps = extracted.exif?.gps || {};
  const iptc = extracted.iptc || {};
  const xmp = extracted.xmp || {};
  const structured = structuredFieldMapFromValues([
    xmp["XMP-dc:Subject"],
    xmp["XMP-dc:subject"],
    xmp.Subject,
    xmp.Subjects,
    tags.Keywords,
    tags.XPKeywords,
    iptc.Keywords,
  ]);

  const title = firstValue(iptc.ObjectName, xmp["XMP-dc:Title"], xmp.Title, tags.Title, tags.ObjectName, tags.XPTitle);
  const headline = firstValue(iptc.Headline, xmp["XMP-photoshop:Headline"], xmp.Headline, title);
  const description = firstValue(
    iptc["Caption-Abstract"],
    xmp["XMP-dc:Description"],
    xmp.Description,
    tags.Description,
    tags.ImageDescription,
    tags.XPComment,
    exif.ImageDescription
  );
  const caption = firstValue(description, iptc["Caption-Abstract"], xmp["XMP-dc:Description"]);
  const keywords = keywordValue(iptc.Keywords, xmp["XMP-dc:Subject"], xmp.Subject, tags.Keywords, tags.Subject, tags.XPKeywords);
  const semanticKeywords = keywordValue(structured.semantic_keywords, xmp["XMP-dc:Subject"], xmp.Subject, keywords);
  const searchPhrases = keywordValue(structured.search_phrases, xmp["XMP-dc:Subject"], title, headline, description);
  const author = firstValue(
    iptc["By-line"],
    xmp["XMP-dc:Creator"],
    xmp.Creator,
    tags.Creator,
    tags.Artist,
    tags.ByLine,
    exif.Artist
  );
  const creator = firstValue(xmp["XMP-dc:Creator"], author);
  const publisher = firstValue(iptc.Credit, xmp["XMP-dc:Publisher"], xmp.Publisher);
  const organization = firstValue(structured.organization, publisher);
  const copyright = firstValue(
    iptc.CopyrightNotice,
    xmp["XMP-dc:Rights"],
    xmp.Rights,
    tags.Copyright,
    tags.CopyrightNotice,
    exif.Copyright
  );
  const rights = firstValue(xmp["XMP-dc:Rights"], xmp.Rights, xmp["XMP-xmpRights:UsageTerms"], copyright);
  const copyrightOwner = firstValue(xmp["XMP-xmpRights:Owner"], structured.copyright_owner, copyright, rights);
  const copyrightUrl = firstValue(xmp["XMP-xmpRights:WebStatement"], structured.copyright_url);
  const license = firstValue(xmp["XMP-xmpRights:UsageTerms"], structured.license, rights);
  const subject = firstValue(structured.subject, title, headline, keywords[0]);
  const city = firstValue(iptc.City, xmp["XMP-photoshop:City"], xmp.City);
  const state = firstValue(iptc["Province-State"], xmp["XMP-photoshop:State"], xmp.State);
  const country = firstValue(iptc["Country-PrimaryLocationName"], xmp["XMP-photoshop:Country"], xmp.Country, xmp["XMP-iptcCore:CountryCode"]);
  const latitude = numberValue(tags.GPSLatitude, gps.Latitude, gps.GPSLatitude);
  const longitude = numberValue(tags.GPSLongitude, gps.Longitude, gps.GPSLongitude);

  return compactObject({
    title,
    headline,
    description,
    caption,
    alt_text: firstValue(caption, description, title),
    subject,
    keywords,
    semantic_keywords: semanticKeywords,
    search_phrases: searchPhrases,
    author,
    creator,
    publisher,
    organization,
    copyright,
    copyright_notice: copyright,
    copyright_owner: copyrightOwner,
    copyright_url: copyrightUrl,
    license,
    rights,
    country,
    state,
    city,
    latitude,
    longitude,
    canonical_url: firstValue(xmp["XMP-xmpRights:WebStatement"], structured.canonical_url),
    source_url: firstValue(iptc.Source, xmp["XMP-iptcExt:DigitalSourceType"], structured.source_url),
    vehicle_make: structured.vehicle_make,
    vehicle_model: structured.vehicle_model,
    vehicle_trim: structured.vehicle_trim,
    vehicle_year: structured.vehicle_year,
    vehicle_color: structured.vehicle_color,
    product_name: structured.product_name,
    product_brand: structured.product_brand,
    product_model: structured.product_model,
    sku: structured.sku,
    gtin: structured.gtin,
    mpn: structured.mpn,
  });
}

function mergeMissingImageMetadata(image = {}, extracted = {}) {
  const mapped = mapExtractedMetadataToSeoFields(extracted);
  const merged = { ...image };

  for (const [key, value] of Object.entries(mapped)) {
    if (key === "keywords") {
      if (!Array.isArray(merged.keywords) || merged.keywords.length === 0) merged.keywords = value;
    } else if (merged[key] === undefined || merged[key] === null || merged[key] === "") {
      merged[key] = value;
    }
  }

  return merged;
}

async function writeMetadata(filePath, outputPath, payload) {
  const target = outputPath || filePath;
  await fs.mkdir(path.dirname(target), { recursive: true });
  if (target !== filePath || !(await fs.pathExists(target))) {
    await fs.copy(filePath, target, { overwrite: true, errorOnExist: false });
  }
  if (!(await fs.pathExists(target))) {
    throw new Error(`Failed to prepare metadata output file: ${target}`);
  }

  const tool = await createExifToolInstance(METADATA_CONFIG, defaultLogger.child("ImageMetadataService"));
  try {
    await tool.write(target, payload, ["-overwrite_original"]);
    return { filePath: target, metadata: payload };
  } finally {
    await tool.end();
  }
}

function embedEXIF(filePath, outputPath, image) {
  return writeMetadata(filePath, outputPath, buildEXIFPayload(image));
}

function embedIPTC(filePath, outputPath, image) {
  return writeMetadata(filePath, outputPath, buildIPTCPayload(image));
}

function embedXMP(filePath, outputPath, image) {
  return writeMetadata(filePath, outputPath, buildXMPPayload(image));
}

async function embedAllMetadata(filePath, outputPath, image) {
  const target = outputPath || filePath;
  await fs.mkdir(path.dirname(target), { recursive: true });
  if (target !== filePath || !(await fs.pathExists(target))) {
    await fs.copy(filePath, target, { overwrite: true, errorOnExist: false });
  }
  if (!(await fs.pathExists(target))) {
    throw new Error(`Failed to prepare metadata output file: ${target}`);
  }

  const payload = {
    ...buildEXIFPayload(image),
    ...buildIPTCPayload(image),
    ...buildXMPPayload(image),
  };

  const resolvedTool = await createExifToolInstance(METADATA_CONFIG, defaultLogger.child("ImageMetadataService"));
  try {
    await resolvedTool.write(target, payload, ["-overwrite_original"]);
    return { filePath: target, metadata: payload };
  } finally {
    await resolvedTool.end();
  }
}

let imageMetadataServiceInstance;

function getImageMetadataService() {
  if (!imageMetadataServiceInstance) imageMetadataServiceInstance = new ImageMetadataService();
  return imageMetadataServiceInstance;
}

const imageMetadataService = {
  buildExifToolTags: (...args) => getImageMetadataService().buildExifToolTags(...args),
  close: (...args) => getImageMetadataService().close(...args),
  embedAllMetadata: (filePath, outputPath, image) => getImageMetadataService().embedMetadata(filePath, image, outputPath),
  embedEXIF: (filePath, outputPath, image) => getImageMetadataService().embedEXIF(filePath, image, outputPath),
  embedIPTC: (filePath, outputPath, image) => getImageMetadataService().embedIPTC(filePath, image, outputPath),
  embedMetadata: (...args) => getImageMetadataService().embedMetadata(...args),
  embedXMP: (filePath, outputPath, image) => getImageMetadataService().embedXMP(filePath, image, outputPath),
  extractEXIFFields: (...args) => getImageMetadataService().extractEXIFFields(...args),
  extractEXIF: (...args) => getImageMetadataService().extractEXIF(...args),
  extractImageMetadata: (...args) => getImageMetadataService().extractMetadata(...args),
  extractMetadata: (...args) => getImageMetadataService().extractMetadata(...args),
  extractIPTCFields: (...args) => getImageMetadataService().extractIPTCFields(...args),
  extractIPTC: (...args) => getImageMetadataService().extractIPTC(...args),
  extractXMPFields: (...args) => getImageMetadataService().extractXMPFields(...args),
  extractXMP: (...args) => getImageMetadataService().extractXMP(...args),
  generateSeoFilename: (...args) => getImageMetadataService().generateSeoFilename(...args),
  generateSeoMetadata: (...args) => getImageMetadataService().generateSeoMetadata(...args),
  optimizeImage: (...args) => getImageMetadataService().optimizeImage(...args),
  removeMetadata: (...args) => getImageMetadataService().removeMetadata(...args),
};

module.exports = {
  ImageMetadataService,
  buildEXIFPayload,
  buildExifToolTags,
  buildIPTCPayload,
  buildXMPPayload,
  close: (...args) => getImageMetadataService().close(...args),
  embedAllMetadata: (filePath, outputPath, image) => getImageMetadataService().embedMetadata(filePath, image, outputPath),
  embedEXIF: (filePath, outputPath, image) => getImageMetadataService().embedEXIF(filePath, image, outputPath),
  embedIPTC: (filePath, outputPath, image) => getImageMetadataService().embedIPTC(filePath, image, outputPath),
  embedMetadata: (...args) => getImageMetadataService().embedMetadata(...args),
  embedXMP: (filePath, outputPath, image) => getImageMetadataService().embedXMP(filePath, image, outputPath),
  extractEXIFFields,
  extractEXIF: (...args) => getImageMetadataService().extractEXIF(...args),
  extractImageMetadata: (...args) => getImageMetadataService().extractMetadata(...args),
  extractMetadata: (...args) => getImageMetadataService().extractMetadata(...args),
  extractIPTCFields,
  extractIPTC: (...args) => getImageMetadataService().extractIPTC(...args),
  extractXMPFields,
  extractXMP: (...args) => getImageMetadataService().extractXMP(...args),
  generateSeoFilename,
  generateSeoMetadata: (...args) => getImageMetadataService().generateSeoMetadata(...args),
  imageMetadataService,
  mapExtractedMetadataToSeoFields,
  mapSeoImageToMetadata,
  mergeMissingImageMetadata,
  optimizeImage,
  removeMetadata: (...args) => getImageMetadataService().removeMetadata(...args),
};
