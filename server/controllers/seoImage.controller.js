const mongoose = require("mongoose");
const SEOImage = require("../models/seoImage.model");
const {
  createSeoImageUploadMiddleware,
  normalizeSeoImageInput,
  syncCloudinaryMetadata,
  verifyCloudinaryWebhook,
} = require("../services/cloudinary.service");
const { generateImageSeoFields } = require("../services/imageSeo.service");
const { generateAiSeoFields } = require("../services/imageSeoAi.service");
const { buildImageObjectSchema } = require("../services/schemaOrg.service");
const { submitPublishedResource } = require("../services/indexNow.service");
const imageMetadataService = require("../services/imageMetadata.service");
const { serializeSEOImage } = require("../serializers/seoImage.serializer");
const { validateSEOImage } = require("../validations/seoImage.validation");

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

let uploadMiddlewareInstance;

function uploadMiddleware(req, res, next) {
  try {
    if (!uploadMiddlewareInstance) uploadMiddlewareInstance = createSeoImageUploadMiddleware("image");
    return uploadMiddlewareInstance(req, res, next);
  } catch (error) {
    return next(error);
  }
}

async function syncImageDocument(image) {
  if (!image?.cloudinary_public_id) return null;
  const result = await syncCloudinaryMetadata(image.cloudinary_public_id, image.toObject ? image.toObject() : image);
  image.cloudinary_context = result.context || image.cloudinary_context;
  image.cloudinary_metadata = result.metadata || image.cloudinary_metadata;
  await image.save();
  return result;
}

function submitImageIndexNow(image) {
  submitPublishedResource(image.toObject ? image.toObject() : image).catch(() => undefined);
}

const listImages = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.category) filter.category = req.query.category;
  if (req.query.language) filter.language = req.query.language;
  if (req.query.public != null) filter.is_public = req.query.public === "true";

  const images = await SEOImage.find(filter).sort({ featured: -1, createdAt: -1 }).limit(Number(req.query.limit || 50));
  res.json({ data: images.map(serializeSEOImage) });
});

const getImage = asyncHandler(async (req, res) => {
  const conditions = [{ cloudinary_public_id: req.params.idOrPublicId }];
  if (mongoose.isValidObjectId(req.params.idOrPublicId)) conditions.push({ _id: req.params.idOrPublicId });
  const image = await SEOImage.findOne({ $or: conditions });
  if (!image) return res.status(404).json({ message: "Image not found" });
  return res.json({ data: serializeSEOImage(image) });
});

const createImage = asyncHandler(async (req, res) => {
  const input = normalizeSeoImageInput(req.body);
  const generated = generateImageSeoFields(input);
  const payload = { ...input, ...generated };
  const { error } = validateSEOImage(payload);
  if (error) return res.status(400).json({ errors: error.details });

  const image = await SEOImage.create(payload);
  let cloudinarySync = null;
  if (image.cloudinary_public_id) {
    cloudinarySync = await syncImageDocument(image);
  }
  submitImageIndexNow(image);
  return res.status(201).json({ data: serializeSEOImage(image), cloudinary: cloudinarySync });
});

const updateImage = asyncHandler(async (req, res) => {
  const input = normalizeSeoImageInput(req.body);
  const payload = { ...input, ...generateImageSeoFields(input) };
  const { error } = validateSEOImage({ image_url: "placeholder", ...payload });
  if (error) return res.status(400).json({ errors: error.details });
  delete payload.image_url;

  const image = await SEOImage.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
  if (!image) return res.status(404).json({ message: "Image not found" });
  let cloudinarySync = null;
  if (image.cloudinary_public_id) {
    cloudinarySync = await syncImageDocument(image);
  }
  submitImageIndexNow(image);
  return res.json({ data: serializeSEOImage(image), cloudinary: cloudinarySync });
});

const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Image file is required" });

  const input = normalizeSeoImageInput(req.body);
  const generated = generateImageSeoFields(input);
  const payload = {
    ...input,
    ...generated,
    image_url: req.file.path || req.file.secure_url,
    thumbnail_url: req.file.path || req.file.secure_url,
    original_filename: req.file.originalname,
    mime_type: req.file.mimetype,
    file_size: req.file.size,
    cloudinary_public_id: req.file.filename || req.file.public_id,
    cloudinary_secure_url: req.file.path || req.file.secure_url,
    cloudinary_folder: input.cloudinary_folder || process.env.CLOUDINARY_SEO_FOLDER || process.env.CLOUDINARY_FOLDER,
  };

  const { error } = validateSEOImage(payload);
  if (error) return res.status(400).json({ errors: error.details });

  const image = await SEOImage.findOneAndUpdate(
    { cloudinary_public_id: payload.cloudinary_public_id },
    { $set: payload },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  submitImageIndexNow(image);
  return res.status(201).json({ data: serializeSEOImage(image), file: req.file });
});

const deleteImage = asyncHandler(async (req, res) => {
  const image = await SEOImage.findByIdAndDelete(req.params.id);
  if (!image) return res.status(404).json({ message: "Image not found" });
  return res.status(204).send();
});

const generateImageSchema = asyncHandler(async (req, res) => {
  const image = await SEOImage.findById(req.params.id);
  if (!image) return res.status(404).json({ message: "Image not found" });
  return res.json({ data: buildImageObjectSchema(image.toObject()) });
});

const syncImageCloudinaryMetadata = asyncHandler(async (req, res) => {
  const image = await SEOImage.findById(req.params.id);
  if (!image) return res.status(404).json({ message: "Image not found" });
  if (!image.cloudinary_public_id) return res.status(400).json({ message: "cloudinary_public_id is required" });

  const result = await syncImageDocument(image);

  return res.json({ data: serializeSEOImage(image), cloudinary: result });
});

const embedImageMetadata = asyncHandler(async (req, res) => {
  const image = await SEOImage.findById(req.params.id);
  if (!image) return res.status(404).json({ message: "Image not found" });

  const imagePath = req.body?.imagePath || req.body?.path || image.local_path || image.file_path;
  if (!imagePath) {
    return res.status(400).json({
      message: "A local imagePath is required to embed EXIF/IPTC/XMP metadata.",
    });
  }

  const metadata = imageMetadataService.generateSeoMetadata(image.toObject());
  const result = await imageMetadataService.embedMetadata(imagePath, metadata, req.body?.outputPath);

  return res.json({
    data: serializeSEOImage(image),
    metadata,
    embedded: result,
  });
});

const generateImageAiSeo = asyncHandler(async (req, res) => {
  const input = normalizeSeoImageInput(req.body);
  const seo = await generateAiSeoFields(input, {
    provider: req.body?.provider || process.env.AI_SEO_PROVIDER || "auto",
    timeoutMs: Number(process.env.AI_SEO_TIMEOUT_MS || 12000),
    retries: Number(process.env.AI_SEO_RETRIES || 1),
  });
  return res.json({ data: seo });
});

const handleCloudinaryWebhook = asyncHandler(async (req, res) => {
  if (!verifyCloudinaryWebhook(req)) {
    return res.status(401).json({ message: "Invalid Cloudinary webhook signature" });
  }

  const payload = req.body || {};
  const publicId = payload.public_id || payload.publicId;
  if (!publicId) return res.status(202).json({ ok: true, ignored: "missing public_id" });

  const update = {
    cloudinary_public_id: publicId,
    cloudinary_asset_id: payload.asset_id,
    cloudinary_version: payload.version,
    cloudinary_folder: payload.folder,
    cloudinary_secure_url: payload.secure_url,
    image_url: payload.secure_url,
    thumbnail_url: payload.secure_url,
    mime_type: payload.resource_type === "image" && payload.format ? `image/${payload.format}` : undefined,
    width: payload.width,
    height: payload.height,
    file_size: payload.bytes,
    cloudinary_tags: payload.tags || [],
    cloudinary_context: payload.context,
    cloudinary_metadata: payload.metadata,
  };

  Object.keys(update).forEach((key) => update[key] === undefined && delete update[key]);
  const image = await SEOImage.findOneAndUpdate(
    { cloudinary_public_id: publicId },
    { $set: update },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  return res.json({ ok: true, data: serializeSEOImage(image) });
});

module.exports = {
  createImage,
  deleteImage,
  embedImageMetadata,
  generateImageSchema,
  generateImageAiSeo,
  getImage,
  handleCloudinaryWebhook,
  listImages,
  syncImageCloudinaryMetadata,
  updateImage,
  uploadImage,
  uploadMiddleware,
};
