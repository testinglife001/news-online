const Joi = require("joi");

const imageSeoAiInputSchema = Joi.object({
  title: Joi.string().max(220).allow("", null),
  headline: Joi.string().max(220).allow("", null),
  description: Joi.string().max(1000).allow("", null),
  caption: Joi.string().max(1000).allow("", null),
  subject: Joi.string().max(220).allow("", null),
  category: Joi.string().max(120).allow("", null),
  subcategory: Joi.string().max(120).allow("", null),
  intent: Joi.string().max(80).allow("", null),
  audience: Joi.string().max(80).allow("", null),
  city: Joi.string().max(120).allow("", null),
  state: Joi.string().max(120).allow("", null),
  country: Joi.string().max(120).allow("", null),
  vehicle_make: Joi.string().max(120).allow("", null),
  vehicle_model: Joi.string().max(120).allow("", null),
  vehicle_trim: Joi.string().max(120).allow("", null),
  vehicle_year: Joi.alternatives().try(Joi.number().integer().min(1886), Joi.string().max(20)).allow("", null),
  vehicle_color: Joi.string().max(80).allow("", null),
  product_name: Joi.string().max(160).allow("", null),
  product_brand: Joi.string().max(160).allow("", null),
  product_model: Joi.string().max(160).allow("", null),
  keywords: Joi.array().items(Joi.string().max(120)).max(30).allow(null),
  tags: Joi.array().items(Joi.string().max(120)).max(30).allow(null),
  semantic_keywords: Joi.array().items(Joi.string().max(120)).max(30).allow(null),
  search_phrases: Joi.array().items(Joi.string().max(160)).max(30).allow(null),
  ai_generated_tags: Joi.array().items(Joi.string().max(120)).max(30).allow(null),
  hashtags: Joi.array().items(Joi.string().max(120)).max(30).allow(null),
  language: Joi.string().max(20).allow("", null),
}).unknown(true);

module.exports = {
  imageSeoAiInputSchema,
};
