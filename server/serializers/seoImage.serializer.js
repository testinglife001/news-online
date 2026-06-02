const { buildImageObjectSchema } = require("../services/schemaOrg.service");

function serializeSEOImage(image) {
  if (!image) return null;
  const doc = typeof image.toObject === "function" ? image.toObject({ virtuals: true }) : image;
  return {
    ...doc,
    altText: doc.altText || doc.alt_text,
    focusKeyword: doc.focusKeyword || doc.focus_keyword,
    semanticKeywords: doc.semanticKeywords || doc.semantic_keywords,
    objectsDetected: doc.objectsDetected || doc.objects_detected,
    dominantColor: doc.dominantColor || doc.dominant_color,
    imageType: doc.imageType || doc.image_type,
    facesCount: doc.facesCount ?? doc.faces_count,
    copyrightOwner: doc.copyrightOwner || doc.copyright_owner,
    publicId: doc.publicId || doc.cloudinary_public_id,
    secureUrl: doc.secureUrl || doc.cloudinary_secure_url,
    assetId: doc.assetId || doc.cloudinary_asset_id,
    context: doc.context || doc.cloudinary_context,
    metadata: doc.metadata || doc.cloudinary_metadata,
    ogTitle: doc.ogTitle || doc.og_title,
    ogDescription: doc.ogDescription || doc.og_description,
    twitterTitle: doc.twitterTitle || doc.twitter_title,
    allowIndexing: doc.allowIndexing ?? doc.allow_indexing,
    includeInSitemap: doc.includeInSitemap ?? doc.include_in_sitemap,
    isPublic: doc.isPublic ?? doc.is_public,
    schema_json: buildImageObjectSchema(doc),
  };
}

module.exports = {
  serializeSEOImage,
};
