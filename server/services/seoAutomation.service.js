function slugify(value = "") {
  return String(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function uniqueTerms(values = []) {
  return [...new Set(values.filter(Boolean).map((value) => String(value).trim().toLowerCase()).filter(Boolean))];
}

function buildSeoFilename(image, extension = "jpg") {
  const parts = [
    image.product_brand || image.vehicle_make,
    image.product_model || image.vehicle_model,
    image.vehicle_year,
    image.vehicle_color,
    image.category || image.topic,
    image.city,
    image.country,
  ];
  const basename = slugify(parts.filter(Boolean).join(" ")) || slugify(image.title || image.original_filename || "image");
  return `${basename}.${String(extension).replace(/^\./, "")}`;
}

function generateImageSeoFields(input = {}) {
  const titleParts = [
    input.vehicle_year,
    input.vehicle_make || input.product_brand,
    input.vehicle_model || input.product_model || input.product_name,
    input.vehicle_color,
    input.city,
  ].filter(Boolean);
  const title = input.title || titleParts.join(" ") || input.headline || input.original_filename;
  const keywords = uniqueTerms([
    input.focus_keyword,
    input.category,
    input.subcategory,
    input.topic,
    input.niche,
    input.product_brand,
    input.product_model,
    input.vehicle_make,
    input.vehicle_model,
    input.vehicle_color,
    input.city,
    input.country,
    ...(input.keywords || []),
    ...(input.tags || []),
  ]);

  return {
    title,
    headline: input.headline || title,
    alt_text: input.alt_text || [title, input.category, input.city].filter(Boolean).join(" - ").slice(0, 160),
    caption: input.caption || input.short_description || input.description || title,
    keywords,
    search_phrases: uniqueTerms([title, `${input.category || ""} ${input.city || ""}`, ...(input.search_phrases || [])]),
  };
}

function buildRobotsDirectives(content) {
  const directives = [];
  directives.push(content.robots_index === false || content.robots_noindex ? "noindex" : "index");
  directives.push(content.robots_follow === false || content.robots_nofollow ? "nofollow" : "follow");
  if (content.robots_archive === false) directives.push("noarchive");
  if (content.robots_snippet === false) directives.push("nosnippet");
  if (content.robots_imageindex === false) directives.push("noimageindex");
  return directives.join(", ");
}

module.exports = {
  slugify,
  buildSeoFilename,
  generateImageSeoFields,
  buildRobotsDirectives,
};
