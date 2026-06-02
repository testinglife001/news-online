function isStringArray(value) {
  return value == null || (Array.isArray(value) && value.every((item) => typeof item === "string"));
}

function validateSEOContent(payload = {}) {
  const errors = [];

  if (!payload.title || typeof payload.title !== "string") errors.push("title is required");
  if (payload.slug != null && typeof payload.slug !== "string") errors.push("slug must be a string");
  if (payload.meta_description && payload.meta_description.length > 180) errors.push("meta_description must be 180 characters or less");
  if (payload.meta_title && payload.meta_title.length > 70) errors.push("meta_title must be 70 characters or less");
  if (!isStringArray(payload.meta_keywords)) errors.push("meta_keywords must be an array of strings");
  if (!isStringArray(payload.secondary_keywords)) errors.push("secondary_keywords must be an array of strings");
  if (payload.priority != null && (Number(payload.priority) < 0 || Number(payload.priority) > 1)) errors.push("priority must be between 0 and 1");
  if (payload.latitude != null && (Number(payload.latitude) < -90 || Number(payload.latitude) > 90)) errors.push("latitude must be between -90 and 90");
  if (payload.longitude != null && (Number(payload.longitude) < -180 || Number(payload.longitude) > 180)) errors.push("longitude must be between -180 and 180");

  return { value: payload, error: errors.length ? { details: errors.map((message) => ({ message })) } : null };
}

module.exports = {
  validateSEOContent,
};
