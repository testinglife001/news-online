const { Content } = require("../models/content.model");
const Article = require("../models/article.model");
const News = require("../models/news.model");
const Report = require("../models/report.model");
const { contentValidationSchema } = require("../validations/content.validation");
const { serializeContent } = require("../serializers/content.serializer");

const modelByKind = {
  Content,
  Article,
  News,
  Report,
  article: Article,
  news: News,
  report: Report,
};

function pickModel(kind = "Content") {
  return modelByKind[kind] || Content;
}

function siteContext() {
  return {
    name: process.env.SITE_NAME,
    url: process.env.SITE_URL,
    logo: process.env.SITE_LOGO_URL,
  };
}

async function listContent(req, res, next) {
  try {
    const query = {};
    if (req.query.status) query.status = req.query.status;
    if (req.query.kind) query.content_kind = req.query.kind;
    const items = await Content.find(query).sort({ published_at: -1, createdAt: -1 }).limit(Number(req.query.limit) || 50);
    res.json({ data: items.map((item) => serializeContent(item, siteContext())) });
  } catch (error) {
    next(error);
  }
}

async function getContent(req, res, next) {
  try {
    const item = await Content.findOne({ slug: req.params.slug });
    if (!item) return res.status(404).json({ message: "Content not found" });
    return res.json({ data: serializeContent(item, siteContext()) });
  } catch (error) {
    return next(error);
  }
}

async function createContent(req, res, next) {
  try {
    const { error, value } = contentValidationSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) return res.status(400).json({ message: "Validation failed", details: error.details });
    const Model = pickModel(req.params.kind || req.body.content_kind);
    const item = await Model.create(value);
    return res.status(201).json({ data: serializeContent(item, siteContext()) });
  } catch (error) {
    return next(error);
  }
}

async function updateContent(req, res, next) {
  try {
    const { error, value } = contentValidationSchema.fork(["title", "slug", "content"], (schema) => schema.optional()).validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) return res.status(400).json({ message: "Validation failed", details: error.details });
    const item = await Content.findByIdAndUpdate(req.params.id, value, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ message: "Content not found" });
    return res.json({ data: serializeContent(item, siteContext()) });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listContent,
  getContent,
  createContent,
  updateContent,
};
