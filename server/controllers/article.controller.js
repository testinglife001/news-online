const { submitPublishedResource } = require("../services/indexNow.service");
const Article = require("../models/Article.model");
const { contentValidationSchema } = require("../validations/content.validation");
const { serializeContent } = require("../serializers/content.serializer");

function siteContext() {
  return {
    name: process.env.SITE_NAME,
    url: process.env.SITE_URL || process.env.BASE_URL,
    logo: process.env.SITE_LOGO_URL,
  };
}

async function list(req, res, next) {
  try {
    const query = {};
    if (req.query.status) query.status = req.query.status;
    if (req.query.category) query.category = req.query.category;
    if (req.query.subCategory) query.sub_category = req.query.subCategory;

    const page = Math.max(Number(req.query.page || 1), 1);
    const limit = Math.min(Math.max(Number(req.query.limit || 20), 1), 100);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Article.find(query).sort({ publishedAt: -1, published_at: -1, createdAt: -1 }).skip(skip).limit(limit),
      Article.countDocuments(query),
    ]);

    return res.json({
      data: items.map((item) => serializeContent(item, siteContext())),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const { error, value } = contentValidationSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) return res.status(400).json({ message: "Validation failed", details: error.details });
    const article = await Article.create({ ...value, schemaType: value.schemaType || "Article" });
    return res.status(201).json({ data: serializeContent(article, siteContext()) });
  } catch (error) {
    return next(error);
  }
}

async function getBySlug(req, res, next) {
  try {
    const article = await Article.findOne({ slug: req.params.slug });
    if (!article) return res.status(404).json({ message: "Article not found" });
    return res.json({ data: serializeContent(article, siteContext()) });
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const { error, value } = contentValidationSchema.fork(["title", "slug", "content"], (schema) => schema.optional()).validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) return res.status(400).json({ message: "Validation failed", details: error.details });
    const article = await Article.findByIdAndUpdate(req.params.id, value, { new: true, runValidators: true });
    if (!article) return res.status(404).json({ message: "Article not found" });
    return res.json({ data: serializeContent(article, siteContext()) });
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    const deleted = await Article.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Article not found" });
    return res.json({ success: true, data: deleted });
  } catch (error) {
    return next(error);
  }
}

async function publish(req, res, next) {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ message: "Article not found" });

    article.status = "published";
    article.publishedAt = article.publishedAt || new Date();
    article.publish_date = article.publish_date || article.publishedAt;
    article.lastModified = new Date();
    await article.save();

    submitPublishedResource(article.toObject()).catch(() => undefined);
    return res.json({ success: true, data: article });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  list,
  create,
  getBySlug,
  update,
  delete: remove,
  remove,
  publish,
};
