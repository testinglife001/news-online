const slugify = require("slugify");

function first(...values) {
  return values.find((value) => value !== undefined && value !== null && String(value).trim() !== "");
}

function generateSeoFilename(data = {}) {
  console.log("[SEO_FILENAME][generateSeoFilename]", data.title || data.vehicleMake || data.vehicle_make || "");
  const vehicleParts = [
    first(data.vehicleMake, data.vehicle_make),
    first(data.vehicleModel, data.vehicle_model),
    first(data.vehicleYear, data.vehicle_year),
    first(data.vehicleColor, data.vehicle_color),
    data.city,
  ].filter(Boolean);
  const fallbackParts = [
    data.title,
    Array.isArray(data.keywords) ? data.keywords[0] : undefined,
    data.country,
  ].filter(Boolean);
  const source = (vehicleParts.length ? vehicleParts : fallbackParts).join(" ") || "seo-image";
  const stripped = source.replace(/&/g, " ").replace(/[^a-zA-Z0-9\s-]/g, " ");
  const base = slugify(stripped, { lower: true, strict: true, trim: true })
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .slice(0, 80)
    .replace(/-+$/g, "") || "seo-image";
  return `${base}.jpg`;
}

module.exports = {
  generateSeoFilename,
};
