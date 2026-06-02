const mongoose = require("mongoose");
const { Content } = require("./content.model");

const ArticleSchema = new mongoose.Schema({}, { _id: false });

ArticleSchema.pre("validate", function setArticleSchemaType(next) {
  if (!this.schemaType) this.schemaType = "Article";
  if (!this.schema_type) this.schema_type = "Article";
  next();
});

const Article = Content.discriminators?.Article || Content.discriminator("Article", ArticleSchema);

module.exports = Article;
