const mongoose = require("mongoose");
const { Content } = require("./content.model");

const NewsSchema = new mongoose.Schema(
  {
    dateline: { type: String, trim: true },
    section: { type: String, trim: true, index: true },
    breaking: { type: Boolean, default: false, index: true },
  },
  { _id: false }
);

NewsSchema.pre("validate", function setNewsSchemaType(next) {
  this.schemaType = "NewsArticle";
  this.schema_type = "NewsArticle";
  if (!this.news_sitemap_include && this.status === "published") this.news_sitemap_include = true;
  next();
});

const News = mongoose.models.News || Content.discriminator("News", NewsSchema);

module.exports = News;
