const { v2: cloudinary } = require("cloudinary");
const path = require("path");
const { logger: defaultLogger } = require("../utils/logger");
const { generateImageSeoFields } = require("./imageSeo.service");
const {
  buildCloudinaryContext,
  buildCloudinaryStructuredMetadata,
  buildCloudinaryTags,
  normalizeCloudinarySeoInput,
} = require("./cloudinaryMetadata.service");

const log = defaultLogger.child("CloudinarySeoService");

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_NAME,
    api_key: process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_SECRET,
    secure: true,
  });
  return cloudinary;
}

function stripExtension(value = "") {
  return String(value || "").replace(/\.[^.]+$/, "");
}

function compactObject(input = {}) {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined && value !== null && value !== "")
  );
}

function buildSeoUploadPayload(imageDoc = {}) {
  const input = normalizeCloudinarySeoInput(imageDoc.toObject ? imageDoc.toObject() : imageDoc);
  const generated = generateImageSeoFields(input);
  const image = { ...input, ...generated };
  const publicId = stripExtension(image.seo_filename || image.cloudinary_public_id || image.public_id);

  return {
    image,
    tags: buildCloudinaryTags(image),
    context: buildCloudinaryContext(image),
    metadata: buildCloudinaryStructuredMetadata(image),
    uploadOptions: compactObject({
      folder: image.cloudinary_folder || process.env.CLOUDINARY_SEO_FOLDER || process.env.CLOUDINARY_FOLDER || "seo-cms",
      public_id: publicId || undefined,
      display_name: image.title,
      tags: buildCloudinaryTags(image),
      context: buildCloudinaryContext(image),
      metadata: buildCloudinaryStructuredMetadata(image),
      use_filename: true,
      unique_filename: false,
      overwrite: true,
      resource_type: "image",
      transformation: [{ quality: "auto", fetch_format: "auto" }],
    }),
  };
}

async function uploadWithSeoMetadata(filePath, imageDoc = {}, options = {}) {
  if (!filePath) throw new TypeError("filePath is required");
  const client = configureCloudinary();
  const payload = buildSeoUploadPayload({ ...imageDoc, ...options.image });

  try {
    const result = await client.uploader.upload(filePath, {
      ...payload.uploadOptions,
      ...options.uploadOptions,
    });

    return {
      ...result,
      cloudinary_public_id: result.public_id,
      cloudinary_secure_url: result.secure_url,
      seo_filename: payload.image.seo_filename || path.basename(filePath),
      tags: payload.tags,
      context: payload.context,
      metadata: payload.metadata,
    };
  } catch (error) {
    log.error("Cloudinary SEO upload failed", { filePath, error });
    throw error;
  }
}

async function syncMetadataToCloudinary(publicId, imageDoc = {}, options = {}) {
  if (!publicId) throw new TypeError("publicId is required");
  const client = configureCloudinary();
  const payload = buildSeoUploadPayload(imageDoc);

  try {
    return client.uploader.explicit(publicId, {
      type: "upload",
      resource_type: "image",
      tags: payload.tags,
      context: payload.context,
      metadata: payload.metadata,
      ...options,
    });
  } catch (error) {
    log.error("Cloudinary SEO metadata sync failed", { publicId, error });
    throw error;
  }
}

module.exports = {
  buildSeoUploadPayload,
  configureCloudinary,
  syncMetadataToCloudinary,
  uploadWithSeoMetadata,
};
