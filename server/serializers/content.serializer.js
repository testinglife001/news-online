const { buildRobotsDirectives } = require("../services/seoAutomation.service");
const { buildArticleSchema, buildNewsSchema, buildReportSchema } = require("../services/schemaOrg.service");

function serializeContent(content, site = {}) {
  const raw = content.toObject ? content.toObject() : content;
  const schema =
    raw.content_kind === "News"
      ? buildNewsSchema(raw, site)
      : raw.content_kind === "Report"
        ? buildReportSchema(raw, site)
        : buildArticleSchema(raw, site);

  return {
    ...raw,
    robots: buildRobotsDirectives(raw),
    schema_json: raw.schema_json || schema,
  };
}

module.exports = { serializeContent };
