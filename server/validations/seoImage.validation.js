function isStringArray(value) {
  return value == null || (Array.isArray(value) && value.every((item) => typeof item === "string"));
}

function validateSEOImage(payload = {}) {
  const errors = [];

  if (!payload.image_url || typeof payload.image_url !== "string") errors.push("image_url is required");
  if (payload.alt_text && payload.alt_text.length > 180) errors.push("alt_text must be 180 characters or less");
  if (payload.title && payload.title.length > 180) errors.push("title must be 180 characters or less");
  if (payload.caption && payload.caption.length > 600) errors.push("caption must be 600 characters or less");
  if (!isStringArray(payload.keywords)) errors.push("keywords must be an array of strings");
  if (!isStringArray(payload.tags)) errors.push("tags must be an array of strings");
  if (payload.width != null && Number(payload.width) < 0) errors.push("width must be positive");
  if (payload.height != null && Number(payload.height) < 0) errors.push("height must be positive");
  if (payload.latitude != null && (Number(payload.latitude) < -90 || Number(payload.latitude) > 90)) errors.push("latitude must be between -90 and 90");
  if (payload.longitude != null && (Number(payload.longitude) < -180 || Number(payload.longitude) > 180)) errors.push("longitude must be between -180 and 180");

  return { value: payload, error: errors.length ? { details: errors.map((message) => ({ message })) } : null };
}

module.exports = {
  validateSEOImage,
};
