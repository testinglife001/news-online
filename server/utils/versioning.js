const ContentVersion = require("../models/ContentVersion");

const pickVersionSnapshot = (doc = {}) => ({
  title: doc.title || "",
  subtitle: doc.subtitle || "",
  summary: doc.summary || "",
  slug: doc.slug || "",
  body: doc.body || "",
  richText: doc.richText || "",
  blocks: doc.blocks || [],
  heroImage: doc.heroImage || null,
  inlineImages: doc.inlineImages || [],
  multiImages: doc.multiImages || [],
  location: doc.location || "",
  category: doc.category || null,
  subCategory: doc.subCategory || null,
  tags: doc.tags || [],
  status: doc.status || "draft",
  liveUpdates: doc.liveUpdates || [],
  comments: doc.comments || [],
  suggestions: doc.suggestions || [],
  seo: doc.seo || {},
  publishDate: doc.publishDate || null,
  publishedAt: doc.publishedAt || null,
});

const computeDiff = (before = {}, after = {}) => {
  const keys = [
    "title",
    "subtitle",
    "summary",
    "body",
    "richText",
    "blocks",
    "heroImage",
    "inlineImages",
    "multiImages",
    "location",
    "category",
    "subCategory",
    "tags",
    "status",
    "seo",
    "publishDate",
  ];

  const changedFields = keys.filter(
    (key) => JSON.stringify(before?.[key] ?? null) !== JSON.stringify(after?.[key] ?? null)
  );

  return {
    changedFields,
    blockCountBefore: Array.isArray(before?.blocks) ? before.blocks.length : 0,
    blockCountAfter: Array.isArray(after?.blocks) ? after.blocks.length : 0,
    bodyLengthBefore: String(before?.body || "").length,
    bodyLengthAfter: String(after?.body || "").length,
  };
};

const createContentVersion = async ({
  contentType,
  contentId,
  action = "update",
  actor,
  note = "",
  source = "manual",
  beforeSnapshot = null,
  afterSnapshot,
}) => {
  const last = await ContentVersion.findOne({ contentType, contentId }).sort({ version: -1 });
  const nextVersion = (last?.version || 0) + 1;

  const version = await ContentVersion.create({
    contentType,
    contentId,
    version: nextVersion,
    action,
    actor,
    note,
    source,
    diff: computeDiff(beforeSnapshot || {}, afterSnapshot || {}),
    snapshot: afterSnapshot,
  });

  return version;
};

module.exports = {
  pickVersionSnapshot,
  createContentVersion,
};
