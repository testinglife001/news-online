const { generateImageSeoFields } = require("./imageSeo.service");
const { logger: defaultLogger } = require("../utils/logger");

function compactObject(input = {}) {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined && value !== null && value !== "")
  );
}

function normalizeString(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function flatten(values = []) {
  return values.flatMap((value) => {
    if (Array.isArray(value)) return flatten(value);
    if (value === undefined || value === null || value === "") return [];
    return [value];
  });
}

function unique(values = []) {
  const seen = new Set();
  const result = [];
  for (const value of flatten(values).map((item) => normalizeString(item)).filter(Boolean)) {
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }
  return result;
}

function parseMaybeArray(value) {
  if (Array.isArray(value)) return value;
  if (value === undefined || value === null || value === "") return [];
  if (typeof value !== "string") return [value];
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

function stripHash(value) {
  return normalizeString(value)
    .replace(/^#+/, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeSeoInput(input = {}) {
  return {
    ...input,
    alt_text: input.alt_text || input.altText || input.alt,
    caption: input.caption || input.description || input.short_description,
    headline: input.headline || input.og_title || input.ogTitle,
    author: input.author || input.creator,
    language: input.language || input.language_code,
    category: input.category || input.subcategory || input.topic,
    vehicle_model: input.vehicle_model || input.vehicleModel,
    vehicle_year: input.vehicle_year || input.vehicleYear,
    vehicle_color: input.vehicle_color || input.vehicleColor,
    ai_generated_tags: parseMaybeArray(input.ai_generated_tags || input.aiGeneratedTags),
    hashtags: parseMaybeArray(input.hashtags || input.hashTags),
    tags: parseMaybeArray(input.tags),
    keywords: parseMaybeArray(input.keywords),
    semantic_keywords: parseMaybeArray(input.semantic_keywords || input.semanticKeywords),
    search_phrases: parseMaybeArray(input.search_phrases || input.searchPhrases),
    cloudinary_public_id: input.cloudinary_public_id || input.cloudinaryPublicId || input.publicId,
    cloudinary_asset_id: input.cloudinary_asset_id || input.cloudinaryAssetId || input.assetId,
    cloudinary_secure_url: input.cloudinary_secure_url || input.cloudinarySecureUrl || input.secureUrl || input.url,
    cloudinary_tags: parseMaybeArray(input.cloudinary_tags || input.cloudinaryTags),
    cloudinary_context: input.cloudinary_context || input.cloudinaryContext,
    cloudinary_metadata: input.cloudinary_metadata || input.cloudinaryMetadata,
    copyright_owner: input.copyright_owner || input.copyrightOwner,
  };
}

class CloudinaryMetadataService {
  constructor(options = {}) {
    this.log = options.logger || defaultLogger.child("CloudinaryMetadataService");
  }

  buildTags(image = {}) {
    return unique([
      image.cloudinary_tags || [],
      image.tags || [],
      image.ai_generated_tags || [],
      image.hashtags || [],
      image.keywords || [],
      image.semantic_keywords || [],
      image.search_phrases || [],
      image.category,
      image.subcategory,
      image.topic,
      image.product_brand || image.vehicle_make,
      image.product_model || image.vehicle_model,
      image.vehicle_year,
      image.vehicle_color,
      image.brand,
      image.model,
      image.city,
      image.country,
      image.language,
    ]
      .map((value) => (Array.isArray(value) ? value : value == null ? [] : [value]))
      .flat()
      .map((value) => stripHash(value)));
  }

  buildContext(image = {}) {
    return compactObject({
      alt: image.alt_text,
      caption: image.caption,
      headline: image.headline || image.title,
      author: image.author || image.creator,
      language: image.language,
      category: image.category,
      brand: image.product_brand || image.vehicle_make || image.brand,
      model: image.product_model || image.vehicle_model || image.model,
      vehicle_model: image.vehicle_model || image.model,
      copyright: image.copyright_notice || image.copyright_owner,
    });
  }

  buildStructuredMetadata(image = {}) {
    const copyrightOwner = image.copyright_owner || image.copyrightOwner;
    return compactObject({
      title: image.title,
      description: image.description || image.caption,
      category: image.category,
      brand: image.product_brand || image.vehicle_make || image.brand,
      model: image.product_model || image.vehicle_model || image.model,
      country: image.country,
      city: image.city,
      copyright_owner: copyrightOwner,
      copyrightOwner,
      focus_keyword: image.focus_keyword || image.focusKeyword,
      canonical_url: image.canonical_url,
    });
  }

  buildPayload(image = {}, options = {}) {
    const normalizedInput = normalizeSeoInput(image);
    const seo = options.skipSeoGeneration ? normalizedInput : generateImageSeoFields(normalizedInput);
    const normalized = {
      ...normalizedInput,
      ...seo,
    };

    return {
      seo,
      tags: this.buildTags(normalized),
      context: this.buildContext(normalized),
      metadata: this.buildStructuredMetadata(normalized),
      normalized,
      uploadOptions: {
        folder: options.folder || normalized.cloudinary_folder,
        public_id: options.public_id || normalized.cloudinary_public_id,
        overwrite: options.overwrite !== false,
        resource_type: "image",
      },
    };
  }

  buildUploadOptions(image = {}, options = {}) {
    const payload = this.buildPayload(image, options);
    return {
      ...payload.uploadOptions,
      tags: payload.tags,
      context: payload.context,
      metadata: payload.metadata,
      notification_url: options.notification_url,
    };
  }

  async syncAfterUpload(uploadResult = {}, image = {}, options = {}) {
    const payload = this.buildPayload({ ...image, ...uploadResult }, options);
    return {
      ...uploadResult,
      ...payload,
      cloudinary_ready: {
        tags: payload.tags,
        context: payload.context,
        metadata: payload.metadata,
      },
    };
  }

  async syncAfterMetadataUpdate(image = {}, options = {}) {
    return this.syncAfterUpload(image, image, options);
  }

  async syncAfterOptimization(optimizationResult = {}, image = {}, options = {}) {
    const payload = this.buildPayload(
      {
        ...image,
        ...optimizationResult,
        image_type: optimizationResult.format || image.image_type,
        width: optimizationResult.width || image.width,
        height: optimizationResult.height || image.height,
        seo_filename: optimizationResult.seoFilename || optimizationResult.seo_filename || image.seo_filename,
      },
      options
    );

    return {
      ...optimizationResult,
      ...payload,
      cloudinary_ready: {
        tags: payload.tags,
        context: payload.context,
        metadata: payload.metadata,
      },
    };
  }
}

const cloudinaryMetadataService = new CloudinaryMetadataService();

module.exports = {
  CloudinaryMetadataService,
  cloudinaryMetadataService,
  buildCloudinaryContext: (image) => cloudinaryMetadataService.buildContext(image),
  buildCloudinaryStructuredMetadata: (image) => cloudinaryMetadataService.buildStructuredMetadata(image),
  buildCloudinaryTags: (image) => cloudinaryMetadataService.buildTags(image),
  buildCloudinaryUploadOptions: (image, options) => cloudinaryMetadataService.buildUploadOptions(image, options),
  normalizeCloudinarySeoInput: normalizeSeoInput,
};
