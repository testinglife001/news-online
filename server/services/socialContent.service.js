const GeneratedSocialAsset = require("../models/GeneratedSocialAsset");

function stripHtml(value = "") {
  return String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function getContentUrl(content = {}) {
  const siteUrl = (process.env.SITE_URL || process.env.BASE_URL || "").replace(/\/$/, "");
  if (content.canonicalUrl || content.canonical_url) return content.canonicalUrl || content.canonical_url;
  const slug = content.slug || content.seoSlug || content.seo_slug;
  if (!siteUrl || !slug) return "";
  const type = content.content_kind === "Report" || content.kind === "report" ? "reports" : "news";
  return `${siteUrl}/${type}/${slug}`;
}

function buildHashtags(content = {}) {
  const tags = [...(content.tags || []), ...(content.keywords || []), content.category]
    .map((item) => (typeof item === "string" ? item : item?.name || item?.slug))
    .filter(Boolean)
    .slice(0, 6);
  return [...new Set(tags.map((tag) => `#${String(tag).replace(/[^a-zA-Z0-9]/g, "")}`).filter((tag) => tag.length > 1))];
}

function buildCaption(content = {}, provider = "facebook") {
  const title = content.seoTitle || content.seo_title || content.title || "News update";
  const summary = content.metaDescription || content.meta_description || content.summary || content.excerpt || "";
  const url = getContentUrl(content);
  const hashtags = buildHashtags(content).join(" ");
  const limit = provider === "youtube" ? 4800 : 1800;
  return [title, stripHtml(summary), url, hashtags].filter(Boolean).join("\n\n").slice(0, limit);
}

function buildVideoScript(content = {}) {
  const title = content.title || "News update";
  const summary = stripHtml(content.summary || content.excerpt || content.content || content.contentHtml || "");
  const source = content.source ? `Source: ${content.source}.` : "";
  return [
    `Headline: ${title}`,
    summary || "Here are the key facts from this developing story.",
    source,
    "This is an AI-assisted news brief. Review the story before publishing.",
  ].filter(Boolean).join("\n");
}

function buildImagePrompt(content = {}) {
  const title = content.title || "news story";
  const category = content.category ? `category: ${content.category}` : "editorial news";
  const city = content.city ? `location: ${content.city}` : "";
  return `Create a rights-safe editorial news thumbnail for "${title}". Style: clean newsroom graphic, factual, no logos, no real person likeness. ${category}. ${city}`.trim();
}

async function generateSocialAssets(content, options = {}) {
  const provider = options.provider || "local-template";
  const userId = options.userId;
  const base = {
    contentRef: content._id,
    contentModel: options.contentModel || content.content_kind || "Content",
    provider,
    createdBy: userId,
  };
  const assets = await GeneratedSocialAsset.insertMany([
    {
      ...base,
      kind: "caption",
      title: content.title,
      text: buildCaption(content, options.targetProvider || "facebook"),
      metadata: { targetProvider: options.targetProvider || "facebook" },
    },
    {
      ...base,
      kind: "image_prompt",
      title: `${content.title || "News"} thumbnail prompt`,
      text: buildImagePrompt(content),
      prompt: buildImagePrompt(content),
      aspectRatio: "16:9",
    },
    {
      ...base,
      kind: "video_script",
      title: `${content.title || "News"} video script`,
      text: buildVideoScript(content),
      aspectRatio: "9:16",
    },
  ]);
  return assets;
}

module.exports = {
  buildCaption,
  buildHashtags,
  buildImagePrompt,
  buildVideoScript,
  generateSocialAssets,
  getContentUrl,
};
