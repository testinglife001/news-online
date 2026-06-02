const slugify = require("slugify");

const toSlug = (value) => slugify(value || "untitled", { lower: true, strict: true }) || "untitled";

const buildUniqueSlug = async (Model, value, currentId = null) => {
  const base = toSlug(value);
  let candidate = base;
  let suffix = 2;

  while (suffix < 1000) {
    const query = { slug: candidate };
    if (currentId) query._id = { $ne: currentId };
    const exists = await Model.exists(query);
    if (!exists) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }

  return `${base}-${Date.now()}`;
};

module.exports = {
  toSlug,
  buildUniqueSlug,
};
