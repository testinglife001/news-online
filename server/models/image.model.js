const mongoose = require("mongoose");

const { Schema } = mongoose;

const TranslationSchema = new Schema(
  {
    language: { type: String, trim: true },
    value: { type: String, trim: true },
  },
  { _id: false }
);

const EmbeddedImageSchema = new Schema(
  {
    seo_image: { type: Schema.Types.ObjectId, ref: "SEOImage" },

    // Legacy API aliases retained for existing News/Report clients.
    id: String,
    url: { type: String, trim: true },
    alt: { type: String, trim: true },
    sourceUrl: { type: String, trim: true },
    credit: { type: String, trim: true },
    license: { type: String, trim: true },
    focalPoint: { type: String, trim: true },
    role: { type: String, trim: true },
    alignment: { type: String, trim: true },
    cropX: Number,
    cropY: Number,
    zoom: Number,
    rotate: Number,
    displayWidth: Number,
    aspectRatio: { type: String, trim: true },

    image_url: { type: String, trim: true },
    thumbnail_url: { type: String, trim: true },
    original_filename: { type: String, trim: true },
    seo_filename: { type: String, trim: true },
    mime_type: { type: String, trim: true },
    width: { type: Number, min: 0 },
    height: { type: Number, min: 0 },
    file_size: { type: Number, min: 0 },
    checksum_sha256: { type: String, trim: true },

    title: { type: String, trim: true, maxlength: 180 },
    headline: { type: String, trim: true, maxlength: 180 },
    description: { type: String, trim: true, maxlength: 1000 },
    short_description: { type: String, trim: true, maxlength: 220 },
    caption: { type: String, trim: true, maxlength: 500 },
    alt_text: { type: String, trim: true, maxlength: 160, alias: "altText" },
    subject: { type: String, trim: true },
    focus_keyword: { type: String, trim: true, lowercase: true, alias: "focusKeyword" },
    keywords: [{ type: String, trim: true, lowercase: true }],
    semantic_keywords: [{ type: String, trim: true, lowercase: true, alias: "semanticKeywords" }],
    search_phrases: [{ type: String, trim: true, lowercase: true }],

    category: { type: String, trim: true },
    subcategory: { type: String, trim: true },
    topic: { type: String, trim: true },
    niche: { type: String, trim: true },
    content_type: { type: String, trim: true },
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

    copyright_notice: { type: String, trim: true },
    copyright_owner: { type: String, trim: true, alias: "copyrightOwner" },
    copyright_url: { type: String, trim: true },
    license_name: { type: String, trim: true },
    license_url: { type: String, trim: true },
    rights_usage_terms: { type: String, trim: true },

    country: { type: String, trim: true },
    state: { type: String, trim: true },
    city: { type: String, trim: true },
    locality: { type: String, trim: true },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    geo_keywords: [{ type: String, trim: true, lowercase: true }],

    language: { type: String, trim: true, default: "en" },
    language_name: { type: String, trim: true, default: "English" },
    translated_titles: [TranslationSchema],
    translated_descriptions: [TranslationSchema],

    objects_detected: [{ type: String, trim: true, alias: "objectsDetected" }],
    colors: [{ type: String, trim: true }],
    dominant_color: { type: String, trim: true, alias: "dominantColor" },
    emotions: [{ type: String, trim: true }],
    brands_detected: [{ type: String, trim: true }],
    landmarks_detected: [{ type: String, trim: true }],
    faces_count: { type: Number, min: 0, default: 0, alias: "facesCount" },
    image_type: { type: String, trim: true, alias: "imageType" },

    product_name: { type: String, trim: true },
    product_brand: { type: String, trim: true },
    product_model: { type: String, trim: true },
    sku: { type: String, trim: true },
    gtin: { type: String, trim: true },
    mpn: { type: String, trim: true },

    vehicle_make: { type: String, trim: true },
    vehicle_model: { type: String, trim: true },
    vehicle_trim: { type: String, trim: true },
    vehicle_year: { type: Number, min: 1886 },
    vehicle_color: { type: String, trim: true },
    vehicle_body_type: { type: String, trim: true },

    cloudinary_public_id: { type: String, trim: true, alias: "publicId" },
    cloudinary_asset_id: { type: String, trim: true, alias: "assetId" },
    cloudinary_version: { type: String, trim: true },
    cloudinary_folder: { type: String, trim: true },
    cloudinary_secure_url: { type: String, trim: true, alias: "secureUrl" },
    cloudinary_tags: [{ type: String, trim: true }],
    cloudinary_context: { type: Schema.Types.Mixed, alias: "context" },
    cloudinary_metadata: { type: Schema.Types.Mixed, alias: "metadata" },

    og_title: { type: String, trim: true, maxlength: 95, alias: "ogTitle" },
    og_description: { type: String, trim: true, maxlength: 200, alias: "ogDescription" },
    twitter_title: { type: String, trim: true, maxlength: 70, alias: "twitterTitle" },
    twitter_description: { type: String, trim: true, maxlength: 200 },
    pinterest_title: { type: String, trim: true, maxlength: 100 },
    pinterest_description: { type: String, trim: true, maxlength: 500 },

    canonical_url: { type: String, trim: true },
    source_url: { type: String, trim: true },
    landing_page_url: { type: String, trim: true },
    image_sitemap_url: { type: String, trim: true },

    is_public: { type: Boolean, default: true, alias: "isPublic" },
    allow_indexing: { type: Boolean, default: true, alias: "allowIndexing" },
    include_in_sitemap: { type: Boolean, default: true, alias: "includeInSitemap" },
    featured: { type: Boolean, default: false },
  },
  { _id: false }
);

EmbeddedImageSchema.virtual("semanticKeywords")
  .get(function getSemanticKeywords() {
    return this.semantic_keywords;
  })
  .set(function setSemanticKeywords(value) {
    this.semantic_keywords = value;
  });

EmbeddedImageSchema.virtual("objectsDetected")
  .get(function getObjectsDetected() {
    return this.objects_detected;
  })
  .set(function setObjectsDetected(value) {
    this.objects_detected = value;
  });

EmbeddedImageSchema.pre("validate", function normalizeEmbeddedImage(next) {
  if (!this.image_url && this.url) this.image_url = this.url;
  if (!this.url && (this.image_url || this.cloudinary_secure_url)) this.url = this.image_url || this.cloudinary_secure_url;
  if (!this.alt_text && this.alt) this.alt_text = this.alt;
  if (!this.alt && this.alt_text) this.alt = this.alt_text;
  if (!this.source_url && this.sourceUrl) this.source_url = this.sourceUrl;
  if (!this.sourceUrl && this.source_url) this.sourceUrl = this.source_url;
  if (!this.license_name && this.license) this.license_name = this.license;
  if (!this.credit && (this.creator || this.author)) this.credit = this.creator || this.author;
  if (!this.headline && this.title) this.headline = this.title;
  if (!this.short_description && this.description) this.short_description = this.description.slice(0, 220);
  next();
});

module.exports = {
  EmbeddedImageSchema,
  TranslationSchema,
};
