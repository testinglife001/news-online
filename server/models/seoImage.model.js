const mongoose = require("mongoose");
const { generateSeoFilename } = require("../utils/seoFilename");

const { Schema } = mongoose;

const TranslationSchema = new Schema({}, { _id: false, strict: false });
const Mixed = Schema.Types.Mixed;

function field(type, alias, extra = {}) {
  return alias ? { type, alias, ...extra } : { type, ...extra };
}

const SEOImageSchema = new Schema(
  {
    image_url: field(String, "imageUrl", { required: true, trim: true }),
    thumbnail_url: field(String, "thumbnailUrl", { trim: true }),
    webp_url: field(String, "webpUrl", { trim: true }),
    avif_url: field(String, "avifUrl", { trim: true }),
    original_filename: field(String, "originalFilename", { trim: true }),
    seo_filename: field(String, "seoFilename", { trim: true, index: true }),
    mime_type: field(String, "mimeType", { trim: true }),
    width: { type: Number, min: 0 },
    height: { type: Number, min: 0 },
    dimensions: {
      width: { type: Number, min: 0 },
      height: { type: Number, min: 0 },
    },
    file_size: field(Number, "fileSize", { min: 0 }),
    checksum_sha256: field(String, "checksumSha256", { trim: true, index: true }),
    checksum: { type: String, trim: true, index: true },
    responsive_derivatives: [Mixed],

    title: { type: String, trim: true, maxlength: 180 },
    headline: { type: String, trim: true, maxlength: 180 },
    description: { type: String, trim: true, maxlength: 1000 },
    short_description: field(String, "shortDescription", { trim: true, maxlength: 220 }),
    caption: { type: String, trim: true, maxlength: 500 },
    alt_text: field(String, "altText", { required: true, trim: true, maxlength: 180 }),
    subject: { type: String, trim: true },
    focus_keyword: field(String, "focusKeyword", { trim: true, lowercase: true }),
    keywords: [{ type: String, trim: true, lowercase: true }],
    semantic_keywords: [{ type: String, trim: true, lowercase: true }],
    search_phrases: [{ type: String, trim: true, lowercase: true }],

    category: { type: String, trim: true, index: true },
    subcategory: { type: String, trim: true },
    topic: { type: String, trim: true },
    niche: { type: String, trim: true },
    content_type: field(String, "contentType", { trim: true }),
    audience: { type: String, trim: true },
    intent: { type: String, trim: true },

    tags: [{ type: String, trim: true, lowercase: true }],
    hashtags: [{ type: String, trim: true }],
    ai_generated_tags: [{ type: String, trim: true, lowercase: true }],
    custom_tags: [{ type: String, trim: true, lowercase: true }],

    author: { type: String, trim: true },
    creator: { type: String, trim: true },
    contributor: { type: String, trim: true },
    publisher: { type: String, trim: true },
    organization: { type: String, trim: true },

    copyright_notice: field(String, "copyrightNotice", { trim: true }),
    copyright_owner: field(String, "copyrightOwner", { trim: true }),
    copyright_url: field(String, "copyrightUrl", { trim: true }),
    license_name: field(String, "licenseName", { trim: true }),
    license_url: field(String, "licenseUrl", { trim: true }),
    rights_usage_terms: field(String, "rightsUsageTerms", { trim: true }),

    country: { type: String, trim: true },
    state: { type: String, trim: true },
    city: { type: String, trim: true },
    locality: { type: String, trim: true },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    geo_keywords: [{ type: String, trim: true, lowercase: true }],

    language: { type: String, trim: true, default: "en" },
    language_name: field(String, "languageName", { trim: true }),
    translated_titles: { type: TranslationSchema, alias: "translatedTitles" },
    translated_descriptions: { type: TranslationSchema, alias: "translatedDescriptions" },

    objects_detected: [{ type: String, trim: true, lowercase: true }],
    colors: [{ type: String, trim: true, lowercase: true }],
    dominant_color: field(String, "dominantColor", { trim: true }),
    emotions: [{ type: String, trim: true, lowercase: true }],
    brands_detected: [{ type: String, trim: true }],
    landmarks_detected: [{ type: String, trim: true }],
    faces_count: field(Number, "facesCount", { min: 0, default: 0 }),
    image_type: field(String, "imageType", { trim: true }),

    product_name: field(String, "productName", { trim: true }),
    product_brand: field(String, "productBrand", { trim: true }),
    product_model: field(String, "productModel", { trim: true }),
    sku: { type: String, trim: true },
    gtin: { type: String, trim: true },
    mpn: { type: String, trim: true },

    vehicle_make: field(String, "vehicleMake", { trim: true, index: true }),
    vehicle_model: field(String, "vehicleModel", { trim: true, index: true }),
    vehicle_trim: field(String, "vehicleTrim", { trim: true }),
    vehicle_year: field(Number, "vehicleYear", { min: 1886, max: 3000 }),
    vehicle_color: field(String, "vehicleColor", { trim: true }),
    vehicle_body_type: field(String, "vehicleBodyType", { trim: true }),

    cloudinary_public_id: field(String, "cloudinaryPublicId", { trim: true, index: true }),
    cloudinary_asset_id: field(String, "cloudinaryAssetId", { trim: true }),
    cloudinary_version: field(String, "cloudinaryVersion", { trim: true }),
    cloudinary_folder: field(String, "cloudinaryFolder", { trim: true }),
    cloudinary_secure_url: field(String, "cloudinarySecureUrl", { trim: true }),
    cloudinary_tags: [{ type: String, trim: true }],
    cloudinary_context: { type: Mixed, alias: "cloudinaryContext" },
    cloudinary_metadata: { type: Mixed, alias: "cloudinaryMetadata" },

    exif_data: { type: Mixed, alias: "exifData" },
    iptc_data: { type: Mixed, alias: "iptcData" },
    xmp_data: { type: Mixed, alias: "xmpData" },
    camera_make: field(String, "cameraMake", { trim: true }),
    camera_model: field(String, "cameraModel", { trim: true }),
    lens_model: field(String, "lensModel", { trim: true }),
    iso: { type: Number, min: 0 },
    aperture: { type: Number, min: 0 },
    shutter_speed: field(String, "shutterSpeed", { trim: true }),
    focal_length: field(Number, "focalLength", { min: 0 }),
    capture_date: field(Date, "captureDate"),
    gps_latitude: field(Number, "gpsLatitude", { min: -90, max: 90 }),
    gps_longitude: field(Number, "gpsLongitude", { min: -180, max: 180 }),
    gps_altitude: field(Number, "gpsAltitude"),
    orientation: { type: String, trim: true },
    color_space: field(String, "colorSpace", { trim: true }),

    og_title: field(String, "ogTitle", { trim: true, maxlength: 95 }),
    og_description: field(String, "ogDescription", { trim: true, maxlength: 200 }),
    twitter_title: field(String, "twitterTitle", { trim: true, maxlength: 70 }),
    twitter_description: field(String, "twitterDescription", { trim: true, maxlength: 200 }),
    pinterest_title: field(String, "pinterestTitle", { trim: true, maxlength: 95 }),
    pinterest_description: field(String, "pinterestDescription", { trim: true, maxlength: 200 }),

    canonical_url: field(String, "canonicalUrl", { trim: true }),
    source_url: field(String, "sourceUrl", { trim: true }),
    landing_page_url: field(String, "landingPageUrl", { trim: true }),
    image_sitemap_url: field(String, "imageSitemapUrl", { trim: true }),
    is_public: field(Boolean, "isPublic", { default: true, index: true }),
    allow_indexing: field(Boolean, "allowIndexing", { default: true }),
    include_in_sitemap: field(Boolean, "includeInSitemap", { default: true, index: true }),
    featured: { type: Boolean, default: false, index: true },
    indexnow_submit: field(Boolean, "indexNowSubmit", { default: true }),
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

SEOImageSchema.index({ title: "text", description: "text", caption: "text", alt_text: "text", keywords: "text" });

SEOImageSchema.pre("validate", function normalizeSEOImage(next) {
  if (!this.alt_text) this.alt_text = this.title || this.caption || this.original_filename || "SEO image";
  if (!this.title) this.title = this.alt_text;
  if (!this.headline) this.headline = this.title;
  if (!this.caption && this.description) this.caption = this.description;

  if (!this.seo_filename) {
    this.seo_filename = generateSeoFilename({
      vehicleMake: this.vehicle_make,
      vehicleModel: this.vehicle_model,
      vehicleYear: this.vehicle_year,
      vehicleColor: this.vehicle_color,
      city: this.city,
      title: this.title,
      keywords: this.keywords,
      country: this.country,
    });
  }

  if (this.width && !this.dimensions?.width) this.dimensions = { ...(this.dimensions || {}), width: this.width };
  if (this.height && !this.dimensions?.height) this.dimensions = { ...(this.dimensions || {}), height: this.height };
  if (this.dimensions?.width && !this.width) this.width = this.dimensions.width;
  if (this.dimensions?.height && !this.height) this.height = this.dimensions.height;

  if (!this.checksum && this.checksum_sha256) this.checksum = this.checksum_sha256;
  if (!this.checksum_sha256 && this.checksum) this.checksum_sha256 = this.checksum;
  if (!this.canonical_url && this.landing_page_url) this.canonical_url = this.landing_page_url;
  if (!this.image_sitemap_url) this.image_sitemap_url = this.cloudinary_secure_url || this.image_url;
  if (!this.thumbnail_url) this.thumbnail_url = this.webp_url || this.cloudinary_secure_url || this.image_url;
  if (!this.og_title) this.og_title = this.title;
  if (!this.twitter_title) this.twitter_title = this.og_title || this.title;
  if (!this.pinterest_title) this.pinterest_title = this.title;
  next();
});

const SEOImage = mongoose.models.SEOImage || mongoose.model("SEOImage", SEOImageSchema);

module.exports = SEOImage;
module.exports.SEOImageSchema = SEOImageSchema;
