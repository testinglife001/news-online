const mongoose = require("mongoose");
const { Content } = require("../models/content.model");
const Article = require("../models/article.model");
const News = require("../models/news.model");
const Report = require("../models/report.model");
const { submitPublishedResource } = require("../services/indexNow.service");
const {
  buildArticleSchema,
  buildFAQSchema,
  buildNewsSchema,
  buildReportSchema,
  buildSchemaGraph,
} = require("../services/schemaOrg.service");
const { serializeSEOContent } = require("../serializers/seoContent.serializer");
const { validateSEOContent } = require("../validations/seoContent.validation");

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

const modelByKind = {
  article: Article,
  Article,
  news: News,
  News,
  report: Report,
  Report,
  content: Content,
  Content,
};

function getContentModel(kind) {
  return modelByKind[kind] || Content;
}

function buildSchemaForContent(content) {
  const primary = ["news", "News"].includes(content.content_kind || content.kind)
    ? buildNewsSchema(content)
    : ["report", "Report"].includes(content.content_kind || content.kind)
      ? buildReportSchema(content)
      : buildArticleSchema(content);
  const faq = content.faq_content?.length ? buildFAQSchema(content.faq_content) : null;
  return buildSchemaGraph([primary, faq]);
}

const listContent = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.kind) filter.content_kind = req.query.kind;
  if (req.query.language) filter.language = req.query.language;

  const items = await Content.find(filter).sort({ published_at: -1, createdAt: -1 }).limit(Number(req.query.limit || 50));
  res.json({ data: items.map(serializeSEOContent) });
});

const getContent = asyncHandler(async (req, res) => {
  const conditions = [{ slug: req.params.idOrSlug }];
  if (mongoose.isValidObjectId(req.params.idOrSlug)) conditions.push({ _id: req.params.idOrSlug });
  const content = await Content.findOne({ $or: conditions });
  if (!content) return res.status(404).json({ message: "Content not found" });
  return res.json({ data: serializeSEOContent(content) });
});

const createContent = asyncHandler(async (req, res) => {
  const { error, value } = validateSEOContent(req.body);
  if (error) return res.status(400).json({ errors: error.details });

  const Model = getContentModel(value.content_kind || value.kind || value.schema_type);
  const content = await Model.create({
    ...value,
    schema_json: value.schema_json || buildSchemaForContent(value),
  });

  submitPublishedResource(content.toObject()).catch(() => undefined);

  return res.status(201).json({ data: serializeSEOContent(content) });
});

const updateContent = asyncHandler(async (req, res) => {
  const hasTitle = Object.prototype.hasOwnProperty.call(req.body, "title");
  const { error, value } = validateSEOContent({ title: "placeholder", ...req.body });
  if (error) return res.status(400).json({ errors: error.details });
  if (!hasTitle) delete value.title;

  const content = await Content.findByIdAndUpdate(
    req.params.id,
    { ...value, schema_json: value.schema_json || buildSchemaForContent(value) },
    { new: true, runValidators: true },
  );
  if (!content) return res.status(404).json({ message: "Content not found" });

  submitPublishedResource(content.toObject()).catch(() => undefined);

  return res.json({ data: serializeSEOContent(content) });
});

const deleteContent = asyncHandler(async (req, res) => {
  const content = await Content.findByIdAndDelete(req.params.id);
  if (!content) return res.status(404).json({ message: "Content not found" });
  return res.status(204).send();
});

const generateSchema = asyncHandler(async (req, res) => {
  const content = await Content.findById(req.params.id);
  if (!content) return res.status(404).json({ message: "Content not found" });
  const schema = buildSchemaForContent(content.toObject());
  content.schema_json = schema;
  await content.save();
  return res.json({ data: schema });
});

module.exports = {
  createContent,
  deleteContent,
  generateSchema,
  getContent,
  listContent,
  updateContent,
};
