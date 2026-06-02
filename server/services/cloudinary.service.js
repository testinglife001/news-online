const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const { generateImageSeoFields } = require("./imageSeo.service");
const { extractImageMetadata, mergeMissingImageMetadata } = require("./imageMetadata.service");
const { generateAiSeoFields } = require("./imageSeoAi.service");
const {
  cloudinaryMetadataService,
  buildCloudinaryContext: buildCloudinaryMetadataContext,
  buildCloudinaryStructuredMetadata: buildCloudinaryMetadataStructuredMetadata,
  buildCloudinaryTags: buildCloudinaryMetadataTags,
  buildCloudinaryUploadOptions: buildCloudinaryMetadataUploadOptions,
  normalizeCloudinarySeoInput,
} = require("./cloudinaryMetadata.service");
const {
  buildSeoUploadPayload,
  syncMetadataToCloudinary,
  uploadWithSeoMetadata,
} = require("./cloudinarySeo.service");

let cloudinary;

try {
  cloudinary = require("cloudinary").v2;
} catch (error) {
  cloudinary = null;
}

function cloudinaryEnv() {
  return {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_NAME,
    api_key: process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_SECRET,
  };
}

function configureCloudinary() {
  if (!cloudinary) return null;
  cloudinary.config({
    ...cloudinaryEnv(),
    secure: true,
  });
  return cloudinary;
}

function unique(values = []) {
  return [
    ...new Set(
      values
        .flat()
        .filter(Boolean)
        .map((value) => String(value).trim().toLowerCase())
        .filter(Boolean)
    ),
  ];
}

function parseMaybeArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return value ? [value] : [];
  const trimmed = value.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : [trimmed];
    } catch (error) {
      return [trimmed];
    }
  }
  return trimmed.split(",").map((item) => item.trim()).filter(Boolean);
}

function normalizeSeoImageInput(input = {}) {
  const normalized = normalizeCloudinarySeoInput(input);
  return {
    ...input,
    alt_text: input.alt_text || input.altText || input.alt,
    og_title: input.og_title || input.ogTitle,
    og_description: input.og_description || input.ogDescription,
    twitter_title: input.twitter_title || input.twitterTitle,
    short_description: input.short_description || input.shortDescription,
    focus_keyword: input.focus_keyword || input.focusKeyword,
    semantic_keywords: normalized.semantic_keywords,
    search_phrases: normalized.search_phrases,
    ai_generated_tags: normalized.ai_generated_tags,
    hashtags: normalized.hashtags,
    objects_detected: parseMaybeArray(input.objects_detected || input.objectsDetected),
    dominant_color: input.dominant_color || input.dominantColor,
    faces_count: input.faces_count ?? input.facesCount,
    image_type: input.image_type || input.imageType,
    product_brand: input.product_brand || input.productBrand,
    product_model: input.product_model || input.productModel,
    vehicle_make: input.vehicle_make || input.vehicleMake,
    vehicle_model: input.vehicle_model || input.vehicleModel,
    vehicle_trim: input.vehicle_trim || input.vehicleTrim,
    cloudinary_public_id: input.cloudinary_public_id || input.cloudinaryPublicId || input.publicId,
    cloudinary_asset_id: input.cloudinary_asset_id || input.cloudinaryAssetId || input.assetId,
    cloudinary_secure_url: input.cloudinary_secure_url || input.cloudinarySecureUrl || input.secureUrl || input.url,
    cloudinary_tags: parseMaybeArray(input.cloudinary_tags || input.cloudinaryTags || input.cloudinary?.tags),
    cloudinary_context: input.cloudinary_context || input.cloudinaryContext || input.context,
    cloudinary_metadata: input.cloudinary_metadata || input.cloudinaryMetadata || input.metadata,
    copyright_owner: input.copyright_owner || input.copyrightOwner,
    license_url: input.license_url || input.licenseUrl,
    allow_indexing: input.allow_indexing ?? input.allowIndexing,
    include_in_sitemap: input.include_in_sitemap ?? input.includeInSitemap,
    is_public: input.is_public ?? input.isPublic,
    tags: parseMaybeArray(input.tags),
    keywords: parseMaybeArray(input.keywords),
  };
}

function buildCloudinaryTags(image = {}) {
  return buildCloudinaryMetadataTags(image);
}

function buildCloudinaryContext(image = {}) {
  return buildCloudinaryMetadataContext(image);
}

function buildCloudinaryStructuredMetadata(image = {}) {
  return buildCloudinaryMetadataStructuredMetadata(image);
}

function compactMetadata(metadata = {}) {
  return Object.fromEntries(
    Object.entries(metadata).filter(([, value]) => value !== undefined && value !== null && value !== "")
  );
}

function buildCloudinaryUploadOptions(image = {}, options = {}) {
  const normalizedInput = normalizeSeoImageInput(image);
  const payload = buildCloudinaryMetadataUploadOptions(normalizedInput, options);
  const seo = {
    ...normalizedInput,
    ...generateImageSeoFields(normalizedInput),
  };
  return {
    folder: options.folder || seo.cloudinary_folder || process.env.CLOUDINARY_SEO_FOLDER || process.env.CLOUDINARY_FOLDER || "seo-images",
    public_id: options.public_id || seo.cloudinary_public_id || undefined,
    overwrite: options.overwrite !== false,
    resource_type: "image",
    tags: payload.tags,
    context: compactMetadata(payload.context),
    metadata: compactMetadata(payload.metadata),
    notification_url: options.notification_url || process.env.CLOUDINARY_NOTIFICATION_URL || undefined,
  };
}

async function buildCloudinaryUploadOptionsAsync(image = {}, options = {}) {
  const normalizedInput = normalizeSeoImageInput(image);
  const seo = options.useAi === false
    ? {
        ...normalizedInput,
        ...generateImageSeoFields(normalizedInput),
      }
    : await generateAiSeoFields(normalizedInput, {
        provider: options.aiProvider || process.env.AI_SEO_PROVIDER || "auto",
        timeoutMs: options.timeoutMs,
        retries: options.retries,
      });

  const payload = buildCloudinaryMetadataUploadOptions(seo, {
    ...options,
    skipSeoGeneration: true,
  });
  return {
    folder: options.folder || seo.cloudinary_folder || process.env.CLOUDINARY_SEO_FOLDER || process.env.CLOUDINARY_FOLDER || "seo-images",
    public_id: options.public_id || seo.cloudinary_public_id || undefined,
    overwrite: options.overwrite !== false,
    resource_type: "image",
    tags: payload.tags,
    context: compactMetadata(payload.context),
    metadata: compactMetadata(payload.metadata),
    notification_url: options.notification_url || process.env.CLOUDINARY_NOTIFICATION_URL || undefined,
    seo,
  };
}

function createSeoImageUploadMiddleware(fieldName = "image") {
  const client = configureCloudinary();
  if (!client) throw new Error("cloudinary package is not installed");

  const storage = new CloudinaryStorage({
    cloudinary: client,
    params: async (req) => buildCloudinaryUploadOptionsAsync(req.body || {}),
  });

  return multer({
    storage,
    limits: {
      fileSize: Number(process.env.MAX_UPLOAD_BYTES || 10 * 1024 * 1024),
    },
    fileFilter: (req, file, cb) => {
      if (!String(file.mimetype || "").startsWith("image/")) {
        const error = new Error("Only image uploads are allowed");
        error.statusCode = 400;
        return cb(error);
      }
      return cb(null, true);
    },
  }).single(fieldName);
}

async function uploadSeoImage(filePath, image = {}, options = {}) {
  const client = configureCloudinary();
  if (!client) throw new Error("cloudinary package is not installed");
  const extracted = options.skipMetadataExtraction ? null : await extractImageMetadata(filePath).catch(() => null);
  const enriched = extracted ? mergeMissingImageMetadata(image, extracted) : image;
  const payload = await buildCloudinaryUploadOptionsAsync(enriched, options);
  const result = await client.uploader.upload(filePath, payload);
  return cloudinaryMetadataService.syncAfterUpload(result, { ...enriched, ...payload.seo }, options.cloudinaryOptions || {});
}

async function syncCloudinaryMetadata(publicId, image = {}) {
  const client = configureCloudinary();
  if (!client) throw new Error("cloudinary package is not installed");
  if (!publicId) throw new Error("publicId is required");

  const options = buildCloudinaryUploadOptions(image);
  return client.uploader.explicit(publicId, {
    type: "upload",
    resource_type: "image",
    tags: options.tags,
    context: options.context,
    metadata: options.metadata,
  });
}

function verifyCloudinaryWebhook(req) {
  const client = configureCloudinary();
  if (!client) return false;
  if (process.env.CLOUDINARY_WEBHOOK_VERIFY === "false") return true;

  const signature = req.get("x-cld-signature");
  const timestamp = req.get("x-cld-timestamp");
  if (!signature || !timestamp) return process.env.CLOUDINARY_WEBHOOK_VERIFY !== "true";

  const body = typeof req.rawBody === "string" ? req.rawBody : JSON.stringify(req.body || {});
  return client.utils.verifyNotificationSignature(body, Number(timestamp), signature);
}

function contextString(context = {}) {
  return Object.entries(compactMetadata(context))
    .map(([key, value]) => `${key}=${value}`)
    .join("|");
}

class CloudinaryService {
  async uploadImage(localPath, options = {}) {
    console.log("[CLOUDINARY][uploadImage]", localPath);
    const client = configureCloudinary();
    if (!client) throw new Error("cloudinary package is not installed");

    const context = buildCloudinaryContext(options);
    const metadata = buildCloudinaryStructuredMetadata(options);
    const result = await client.uploader.upload(localPath, {
      folder: options.folder || "seo-cms",
      use_filename: true,
      unique_filename: false,
      overwrite: false,
      resource_type: "image",
      tags: options.tags || [],
      context: contextString({
        alt: options.alt || options.altText || options.alt_text,
        caption: options.caption,
        headline: options.headline,
        author: options.author,
        language: options.language,
        category: options.category,
        vehicleModel: options.vehicleModel || options.vehicle_model,
        ...context,
      }),
      metadata: compactMetadata({
        title: options.title,
        description: options.description,
        category: options.category,
        brand: options.brand || options.productBrand || options.vehicleMake,
        model: options.model || options.productModel || options.vehicleModel,
        country: options.country,
        city: options.city,
        copyrightOwner: options.copyrightOwner || options.copyright_owner,
        ...metadata,
      }),
    });

    return {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      assetId: result.asset_id,
      version: result.version,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
      etag: result.etag,
      tags: result.tags,
      context,
      metadata,
      raw: result,
    };
  }

  async updateMetadata(publicId, metadata = {}) {
    console.log("[CLOUDINARY][updateMetadata]", publicId);
    return syncCloudinaryMetadata(publicId, metadata);
  }

  async generateTransformations(publicId) {
    console.log("[CLOUDINARY][generateTransformations]", publicId);
    const client = configureCloudinary();
    if (!client) throw new Error("cloudinary package is not installed");
    return [
      { label: "webp", url: client.url(publicId, { format: "webp", quality: "auto", fetch_format: "auto" }) },
      { label: "avif", url: client.url(publicId, { format: "avif", quality: "auto" }) },
      { label: "thumbnail", url: client.url(publicId, { width: 300, height: 200, crop: "fill" }) },
      { label: "large", url: client.url(publicId, { width: 1200, height: 800, crop: "limit", quality: "auto" }) },
      { label: "og", url: client.url(publicId, { width: 1200, height: 630, crop: "fill", quality: "auto" }) },
    ];
  }
}

module.exports = {
  CloudinaryService,
  buildCloudinaryContext,
  buildCloudinaryStructuredMetadata,
  buildCloudinaryTags,
  buildCloudinaryUploadOptions,
  buildCloudinaryUploadOptionsAsync,
  buildSeoUploadPayload,
  configureCloudinary,
  createSeoImageUploadMiddleware,
  normalizeSeoImageInput,
  syncCloudinaryMetadata,
  syncMetadataToCloudinary,
  uploadWithSeoMetadata,
  uploadSeoImage,
  verifyCloudinaryWebhook,
};
module.exports.cloudinaryService = new CloudinaryService();
