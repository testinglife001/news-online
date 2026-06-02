const { mergeLegacySeo, applySeoPayload } = require("../utils/seoPayload");

function readingTime(html = "") {
  const text = String(html).replace(/<[^>]*>/g, " ");
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function normalizeContentSeoPayload(body = {}, fallback = {}) {
  const payload = {
    ...mergeLegacySeo(body),
  };

  const bodyText = body.body ?? fallback.body ?? "";
  const richText = body.richText ?? fallback.richText ?? bodyText;
  const summary = body.summary ?? fallback.summary ?? "";

  if (body.content !== undefined) payload.content = body.content;
  else if (bodyText) payload.content = bodyText;

  if (body.content_html !== undefined) payload.content_html = body.content_html;
  else if (richText) payload.content_html = richText;

  if (body.plain_text !== undefined) payload.plain_text = body.plain_text;
  if (body.excerpt === undefined && summary) payload.excerpt = String(summary).slice(0, 320);
  if (body.published_at === undefined && (body.publishedAt || body.publishDate)) {
    payload.published_at = body.publishedAt || body.publishDate;
  }

  return payload;
}

function applyContentSeoPayload(document, body = {}) {
  applySeoPayload(document, body);
  const normalized = normalizeContentSeoPayload(body, document);
  Object.entries(normalized).forEach(([field, value]) => {
    document[field] = value;
  });
}

module.exports = {
  applyContentSeoPayload,
  normalizeContentSeoPayload,
  readingTime,
};
