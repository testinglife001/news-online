const SEO_AI_CONFIG = require("../config/seoAi.config");
const { generateImageSeoFields } = require("./imageSeo.service");
const { logger: defaultLogger } = require("../utils/logger");
const { imageSeoAiInputSchema } = require("../validation/imageSeoAi.validation");

function compactObject(input = {}) {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined && value !== null && value !== "")
  );
}

function normalizeText(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ");
}

function flatten(values = []) {
  return values.flatMap((value) => {
    if (Array.isArray(value)) return flatten(value);
    if (value === undefined || value === null || value === "") return [];
    return [value];
  });
}

function unique(values = []) {
  const seen = new Set();
  const result = [];
  for (const value of flatten(values).map((item) => normalizeText(item)).filter(Boolean)) {
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }
  return result;
}

function limit(value, max = 200) {
  return normalizeText(value).slice(0, max);
}

function safeArray(value) {
  return unique(flatten([value]).map((item) => normalizeText(item)).filter(Boolean));
}

function stripHashTag(value) {
  return normalizeText(value).replace(/^#+/, "");
}

function buildSearchIntentTerms(input = {}, base = {}) {
  const title = normalizeText(base.title || input.title || input.headline || input.product_name || input.vehicle_make);
  const location = [input.city || input.locality, input.state, input.country].filter(Boolean).join(" ");
  const objectPhrase = [
    input.vehicle_year,
    input.vehicle_make || input.product_brand,
    input.vehicle_model || input.product_model,
    input.vehicle_trim,
    input.vehicle_color,
  ]
    .filter(Boolean)
    .join(" ");

  return unique([
    title && `${title} photo`,
    title && `${title} image`,
    title && location && `${title} ${location}`,
    objectPhrase && `${objectPhrase} photo`,
    objectPhrase && location && `${objectPhrase} ${location}`,
    input.focus_keyword,
    input.category,
    input.subcategory,
    input.intent,
    input.audience,
  ]);
}

function pickFirst(...values) {
  for (const value of values) {
    if (Array.isArray(value)) {
      const nested = pickFirst(...value);
      if (nested) return nested;
    } else if (value !== undefined && value !== null && String(value).trim()) {
      return String(value).trim();
    }
  }
  return "";
}

function slugify(value) {
  return normalizeText(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildLocalSeoBaseline(input = {}) {
  const base = generateImageSeoFields(input);
  const site = SEO_AI_CONFIG.site || {};
  const canonicalUrl = pickFirst(input.canonical_url, input.canonicalUrl, input.url, input.source_url);
  const sourceUrl = pickFirst(input.source_url, input.sourceUrl, canonicalUrl);
  const publisher = pickFirst(input.publisher, input.organization, input.brand, site.publisher, site.name);
  const organization = pickFirst(input.organization, input.publisher, site.organization, site.name);
  const copyrightOwner = pickFirst(
    input.copyright_owner,
    input.copyrightOwner,
    publisher,
    organization,
    site.copyrightOwner,
    site.name
  );
  const copyrightUrl = pickFirst(input.copyright_url, input.copyrightUrl, canonicalUrl, sourceUrl, site.copyrightUrl);
  const license = pickFirst(input.license, input.license_url, input.licenseUrl, site.licenseUrl);
  const rights = pickFirst(input.rights, license, copyrightOwner);
  const metaTitle = pickFirst(input.meta_title, input.metaTitle, input.seo_title, input.seoTitle, base.title);
  const metaDescription = pickFirst(
    input.meta_description,
    input.metaDescription,
    input.summary,
    input.excerpt,
    base.short_description,
    base.caption
  );
  const ogTitle = pickFirst(input.og_title, input.ogTitle, metaTitle, base.title);
  const ogDescription = pickFirst(input.og_description, input.ogDescription, metaDescription);
  const twitterTitle = pickFirst(input.twitter_title, input.twitterTitle, metaTitle, base.title);
  const twitterDescription = pickFirst(input.twitter_description, input.twitterDescription, metaDescription);
  const seoFilename = pickFirst(input.seo_filename, input.seoFilename, base.seo_filename, base.seoFilename);
  const imageTitle = pickFirst(input.image_title, input.imageTitle, base.title);
  const imageCaption = pickFirst(input.image_caption, input.imageCaption, base.caption);
  const imageDescription = pickFirst(input.image_description, input.imageDescription, metaDescription);
  const imageAlt = pickFirst(input.image_alt, input.imageAlt, input.alt_text, base.alt_text);
  const socialAltText = pickFirst(input.social_alt_text, input.socialAltText, imageAlt);
  const ogImageAlt = pickFirst(input.og_image_alt, input.ogImageAlt, imageAlt);
  const twitterImageAlt = pickFirst(input.twitter_image_alt, input.twitterImageAlt, imageAlt);
  const locationLabel = pickFirst(input.location_label, [input.city, input.state, input.country].filter(Boolean).join(", "));
  const slug = pickFirst(input.slug, slugify(base.title || input.title || input.headline || ""));
  const allowIndexing = input.allowIndexing !== undefined ? Boolean(input.allowIndexing) : input.allow_indexing !== undefined ? Boolean(input.allow_indexing) : true;
  const includeInSitemap = input.includeInSitemap !== undefined ? Boolean(input.includeInSitemap) : input.include_in_sitemap !== undefined ? Boolean(input.include_in_sitemap) : true;
  const schemaType = pickFirst(input.schema_type, input.schemaType, "ImageObject");

  return {
    ...base,
    slug,
    image_title: imageTitle,
    image_caption: imageCaption,
    image_description: imageDescription,
    image_alt: imageAlt,
    social_alt_text: socialAltText,
    og_image_alt: ogImageAlt,
    twitter_image_alt: twitterImageAlt,
    location_label: locationLabel,
    focus_keyword: input.focus_keyword || base.title,
    meta_title: metaTitle,
    meta_description: metaDescription,
    og_title: ogTitle,
    og_description: ogDescription,
    twitter_title: twitterTitle,
    twitter_description: twitterDescription,
    canonical_url: canonicalUrl,
    source_url: sourceUrl,
    publisher,
    organization,
    copyright_owner: copyrightOwner,
    copyright_url: copyrightUrl,
    license,
    rights,
    semantic_keywords: safeArray([
      input.semantic_keywords,
      input.keywords,
      input.tags,
      input.ai_generated_tags,
      input.hashtags,
      buildSearchIntentTerms(input, base),
    ]),
    search_phrases: safeArray([input.search_phrases, buildSearchIntentTerms(input, base)]),
    ai_generated_tags: safeArray([input.ai_generated_tags, input.tags, input.keywords]),
    hashtags: safeArray([input.hashtags, input.category, input.subcategory, input.product_brand || input.vehicle_make]),
    category: input.category || base.subject || input.topic,
    subcategory: input.subcategory || input.topic || input.category,
    intent: input.intent || "informational",
    audience: input.audience || "general",
    brand: input.product_brand || input.vehicle_make || input.brand,
    model: input.product_model || input.vehicle_model || input.model,
    seo_filename: seoFilename,
    seoFilename,
    allowIndexing,
    includeInSitemap,
    schema_type: schemaType,
    schemaType,
  };
}

function extractJson(text = "") {
  const raw = normalizeText(text);
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch (error) {
    return null;
  }
}

function normalizeAiResult(result = {}, input = {}, local = {}) {
  const fields = {
    title: limit(result.title || result.meta_title || local.title, 120),
    headline: limit(result.headline || local.headline || local.title, 160),
    description: limit(result.description || result.meta_description || local.short_description || local.caption, 240),
    caption: limit(result.caption || local.caption || local.description || local.title, 220),
    alt_text: limit(result.alt_text || result.altText || local.alt_text || local.caption || local.title, 160),
    image_title: limit(result.image_title || result.imageTitle || result.title || local.image_title || local.title, 120),
    image_caption: limit(result.image_caption || result.imageCaption || result.caption || local.image_caption || local.caption, 220),
    image_description: limit(
      result.image_description || result.imageDescription || result.description || local.image_description || local.description,
      240
    ),
    image_alt: limit(result.image_alt || result.imageAlt || result.alt_text || local.image_alt || local.alt_text, 160),
    social_alt_text: limit(result.social_alt_text || result.socialAltText || result.alt_text || local.social_alt_text || local.alt_text, 160),
    og_image_alt: limit(result.og_image_alt || result.ogImageAlt || result.alt_text || local.og_image_alt || local.alt_text, 160),
    twitter_image_alt: limit(
      result.twitter_image_alt || result.twitterImageAlt || result.alt_text || local.twitter_image_alt || local.alt_text,
      160
    ),
    focus_keyword: limit(result.focus_keyword || result.focusKeyword || local.focus_keyword || local.title, 90),
    meta_title: limit(result.meta_title || result.metaTitle || result.title || local.meta_title || local.title, 90),
    meta_description: limit(
      result.meta_description || result.metaDescription || result.description || local.meta_description || local.short_description || local.description,
      220
    ),
    og_title: limit(result.og_title || result.ogTitle || result.title || local.og_title || local.meta_title || local.title, 95),
    og_description: limit(
      result.og_description || result.ogDescription || result.description || local.og_description || local.meta_description || local.description,
      220
    ),
    twitter_title: limit(result.twitter_title || result.twitterTitle || result.title || local.twitter_title || local.meta_title || local.title, 70),
    twitter_description: limit(
      result.twitter_description || result.twitterDescription || result.description || local.twitter_description || local.meta_description || local.description,
      220
    ),
    category: limit(result.category || input.category || local.category || local.subject, 80),
    subcategory: limit(result.subcategory || input.subcategory || local.subcategory || local.category, 80),
    intent: limit(result.intent || input.intent || local.intent || "informational", 60),
    audience: limit(result.audience || input.audience || local.audience || "general", 60),
    brand: limit(result.brand || input.product_brand || input.vehicle_make || local.brand, 80),
    model: limit(result.model || input.product_model || input.vehicle_model || local.model, 80),
    publisher: limit(result.publisher || input.publisher || local.publisher || local.organization, 120),
    organization: limit(result.organization || input.organization || local.organization || local.publisher, 120),
    copyright_owner: limit(
      result.copyright_owner || result.copyrightOwner || input.copyright_owner || input.copyrightOwner || local.copyright_owner || local.publisher,
      120
    ),
    copyright_url: limit(
      result.copyright_url || result.copyrightUrl || input.copyright_url || input.copyrightUrl || local.copyright_url || local.canonical_url,
      220
    ),
    license: limit(result.license || result.license_url || result.licenseUrl || input.license || input.license_url || local.license, 220),
    rights: limit(result.rights || input.rights || local.rights || local.license || local.copyright_owner, 220),
    canonical_url: limit(result.canonical_url || result.canonicalUrl || input.canonical_url || input.canonicalUrl || local.canonical_url, 220),
    source_url: limit(result.source_url || result.sourceUrl || input.source_url || input.sourceUrl || local.source_url, 220),
    slug: limit(result.slug || result.slugified || local.slug || slugify(result.title || local.title || input.title), 180),
    location_label: limit(result.location_label || result.locationLabel || input.location_label || local.location_label, 180),
    allowIndexing: result.allowIndexing !== undefined ? Boolean(result.allowIndexing) : input.allowIndexing !== undefined ? Boolean(input.allowIndexing) : local.allowIndexing,
    includeInSitemap: result.includeInSitemap !== undefined ? Boolean(result.includeInSitemap) : input.includeInSitemap !== undefined ? Boolean(input.includeInSitemap) : local.includeInSitemap,
    schemaType: limit(result.schemaType || result.schema_type || input.schemaType || input.schema_type || local.schemaType, 80),
    keywords: safeArray([result.keywords, local.keywords, input.keywords]).slice(0, 20),
    semantic_keywords: safeArray([result.semantic_keywords, result.semanticKeywords, local.semantic_keywords, input.semantic_keywords]).slice(0, 20),
    search_phrases: safeArray([result.search_phrases, result.searchPhrases, local.search_phrases, input.search_phrases]).slice(0, 20),
    ai_generated_tags: safeArray([result.ai_generated_tags, result.aiGeneratedTags, local.ai_generated_tags, input.tags]).slice(0, 20),
    hashtags: unique([result.hashtags, local.hashtags, input.hashtags].flat().map((item) => stripHashTag(item))).slice(0, 20),
    seo_filename: limit(result.seo_filename || result.seoFilename || local.seo_filename || local.seoFilename, 180),
  };

  return compactObject(fields);
}

function buildSystemPrompt() {
  return [
    "You generate SEO metadata for images and related content.",
    "Return JSON only.",
    "Use genuine search intent, not keyword stuffing.",
    "Prioritize on-page content, alt text, schema.org ImageObject fields, sitemap readiness, canonical URLs, descriptive filenames, and crawlable HTTPS image URLs.",
    "Treat page content, captions, surrounding copy, and exact image description as the primary ranking inputs.",
    "Prefer descriptive phrases people actually search for on Google, Bing, Pinterest, and image search.",
    "Do not invent human identities, ownership, publisher names, credentials, or rights data unless explicitly provided by the input or configured defaults.",
    "If author or publisher data is present, preserve it exactly and generate SEO fields around it.",
    "Output fields: title, headline, description, caption, alt_text, image_title, image_caption, image_description, image_alt, social_alt_text, og_image_alt, twitter_image_alt, focus_keyword, meta_title, meta_description, og_title, og_description, twitter_title, twitter_description, keywords, semantic_keywords, search_phrases, ai_generated_tags, hashtags, category, subcategory, intent, audience, brand, model, publisher, organization, copyright_owner, copyright_url, license, rights, canonical_url, source_url, slug, location_label, seo_filename.",
  ].join(" ");
}

function buildUserPrompt(input = {}, local = {}) {
  return JSON.stringify(
    {
      source: {
        title: input.title,
        headline: input.headline,
        description: input.description,
        caption: input.caption,
        body: input.body || input.content || input.text || input.summary,
        excerpt: input.excerpt || input.summary,
        subject: input.subject,
        category: input.category,
        subcategory: input.subcategory,
        intent: input.intent,
        audience: input.audience,
        city: input.city,
        state: input.state,
        country: input.country,
        vehicle_make: input.vehicle_make,
        vehicle_model: input.vehicle_model,
        vehicle_trim: input.vehicle_trim,
        vehicle_year: input.vehicle_year,
        vehicle_color: input.vehicle_color,
        product_name: input.product_name,
        product_brand: input.product_brand,
        product_model: input.product_model,
        author: input.author,
        author_name: input.author_name,
        author_profile_id: input.author_profile_id,
        publisher: input.publisher,
        organization: input.organization,
        publisher_profile_id: input.publisher_profile_id,
        copyright_owner: input.copyright_owner,
        copyright_url: input.copyright_url,
        license: input.license,
        rights: input.rights,
        canonical_url: input.canonical_url,
        source_url: input.source_url,
        ranking_signals: {
          page_content: input.body || input.content || input.text || input.summary || "",
          alt_text: input.alt_text || input.altText || input.image_alt || input.imageAlt || "",
          schema_type: input.schema_type || input.schemaType || "ImageObject",
          sitemap_include: input.includeInSitemap !== undefined ? Boolean(input.includeInSitemap) : true,
          allow_indexing: input.allowIndexing !== undefined ? Boolean(input.allowIndexing) : true,
          seo_filename: input.seo_filename || input.seoFilename || "",
          canonical_url: input.canonical_url || input.canonicalUrl || "",
          image_url: input.image_url || input.imageUrl || input.url || input.source_url || "",
        },
        meta_title: input.meta_title || input.metaTitle,
        meta_description: input.meta_description || input.metaDescription,
        og_title: input.og_title || input.ogTitle,
        og_description: input.og_description || input.ogDescription,
        twitter_title: input.twitter_title || input.twitterTitle,
        twitter_description: input.twitter_description || input.twitterDescription,
        image_title: input.image_title || input.imageTitle,
        image_caption: input.image_caption || input.imageCaption,
        image_description: input.image_description || input.imageDescription,
        image_alt: input.image_alt || input.imageAlt,
        social_alt_text: input.social_alt_text || input.socialAltText,
        og_image_alt: input.og_image_alt || input.ogImageAlt,
        twitter_image_alt: input.twitter_image_alt || input.twitterImageAlt,
        seo_filename: input.seo_filename || input.seoFilename,
        slug: input.slug,
        location_label: input.location_label,
        keywords: input.keywords,
        tags: input.tags,
        semantic_keywords: input.semantic_keywords,
        search_phrases: input.search_phrases,
      },
      baseline: local,
      instructions: {
        output_language: input.language || "en",
        optimize_for: ["Google Images", "Bing Images", "Pinterest", "stock metadata compatibility"],
        priority: [
          "alt text",
          "caption",
          "headline",
          "meta title",
          "meta description",
          "OpenGraph",
          "Twitter Card",
          "page content relevance",
          "structured metadata",
          "descriptive filenames",
          "search intent match",
        ],
      },
    },
    null,
    2
  );
}

async function fetchJson(url, options, timeoutMs) {
  if (typeof fetch !== "function") {
    throw new Error("Global fetch is not available in this Node runtime");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    const text = await response.text();
    if (!response.ok) {
      const error = new Error(`AI provider failed: ${response.status} ${text}`);
      error.statusCode = response.status;
      throw error;
    }
    return { text, json: text ? JSON.parse(text) : {} };
  } finally {
    clearTimeout(timeout);
  }
}

async function callOpenRouter(input, local, model, config, timeoutMs) {
  const body = {
    model,
    messages: [
      { role: "system", content: buildSystemPrompt() },
      { role: "user", content: buildUserPrompt(input, local) },
    ],
    temperature: 0.3,
    max_tokens: 1200,
  };

  const { json } = await fetchJson(
    config.baseUrl,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
        "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost",
        "X-Title": process.env.OPENROUTER_SITE_NAME || "news-online",
      },
      body: JSON.stringify(body),
    },
    timeoutMs
  );

  const text = json?.choices?.[0]?.message?.content || json?.result?.text || JSON.stringify(json);
  return extractJson(text) || json?.result || json;
}

async function callGroq(input, local, model, config, timeoutMs) {
  const body = {
    model,
    messages: [
      { role: "system", content: buildSystemPrompt() },
      { role: "user", content: buildUserPrompt(input, local) },
    ],
    temperature: 0.3,
    max_tokens: 1200,
  };

  const { json } = await fetchJson(
    config.baseUrl,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(body),
    },
    timeoutMs
  );

  const text = json?.choices?.[0]?.message?.content || json?.result?.text || JSON.stringify(json);
  return extractJson(text) || json?.result || json;
}

async function callGemini(input, local, model, config, timeoutMs) {
  const url = `${config.baseUrl}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
  const body = {
    contents: [
      {
        role: "user",
        parts: [{ text: `${buildSystemPrompt()}\n\n${buildUserPrompt(input, local)}` }],
      },
    ],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 1200,
      responseMimeType: "application/json",
    },
  };

  const { json } = await fetchJson(
    url,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
    timeoutMs
  );

  const text = json?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("\n") || JSON.stringify(json);
  return extractJson(text) || json?.result || json;
}

function providerOrder(preference = SEO_AI_CONFIG.provider) {
  const normalized = String(preference || "auto").trim().toLowerCase();
  if (normalized === "openrouter") return ["openrouter"];
  if (normalized === "groq") return ["groq"];
  if (normalized === "gemini") return ["gemini"];
  return ["gemini", "groq", "openrouter"];
}

function providerHasAccess(providerConfig = {}) {
  return Boolean(providerConfig.apiKey);
}

async function generateAiSeoFields(input = {}, options = {}) {
  const { value: sanitizedInput, error } = imageSeoAiInputSchema.validate(input, {
    stripUnknown: false,
    abortEarly: false,
  });
  if (error) {
    defaultLogger.child("ImageSeoAiService").warn("invalid AI SEO input, continuing with sanitized values", {
      error,
    });
  }

  const seoInput = sanitizedInput || input;
  const local = buildLocalSeoBaseline(seoInput);
  if (SEO_AI_CONFIG.enabled === false) {
    return {
      ...local,
      ai_provider: "local",
      ai_model: null,
      ai_source: "disabled",
      ai_fallback_used: true,
    };
  }

  const timeoutMs = Number(options.timeoutMs || SEO_AI_CONFIG.timeoutMs || 12000);
  const providers = providerOrder(options.provider || SEO_AI_CONFIG.provider);
  const attempts = Number(options.retries || SEO_AI_CONFIG.retries || 1);
  let lastError = null;

  for (const providerName of providers) {
    const providerConfig = SEO_AI_CONFIG[providerName];
    if (!providerConfig || !providerHasAccess(providerConfig)) continue;

    const models = providerName === "gemini" ? [providerConfig.model] : providerConfig.models || [];
    let stopProvider = false;
    for (const model of models) {
      if (stopProvider) break;
      for (let attempt = 0; attempt <= attempts; attempt += 1) {
        try {
          const raw =
            providerName === "openrouter"
              ? await callOpenRouter(seoInput, local, model, providerConfig, timeoutMs)
              : providerName === "groq"
                ? await callGroq(seoInput, local, model, providerConfig, timeoutMs)
                : await callGemini(seoInput, local, model, providerConfig, timeoutMs);

          const normalized =
            typeof raw === "object" && raw !== null && raw.title
              ? normalizeAiResult(raw, seoInput, local)
              : normalizeAiResult({ ...(raw?.result || raw || {}), ...(raw?.data || {}) }, seoInput, local);

          return {
            ...local,
            ...normalized,
            seo_filename: normalized.seo_filename || local.seo_filename,
            seoFilename: normalized.seo_filename || normalized.seoFilename || local.seoFilename || local.seo_filename,
            ai_provider: providerName,
            ai_model: model,
            ai_source: "provider",
            ai_fallback_used: false,
          };
        } catch (error) {
          lastError = error;
          if ([401, 403, 429].includes(Number(error.statusCode))) {
            stopProvider = true;
            break;
          }
          if (attempt < attempts) {
            await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
            continue;
          }
          break;
        }
      }
    }
  }

  if (lastError) {
    defaultLogger.child("ImageSeoAiService").warn("AI SEO provider unavailable, using local fallback", {
      error: lastError,
    });
  }

  return {
    ...local,
    ai_provider: "local",
    ai_model: null,
    ai_source: "fallback",
    ai_fallback_used: true,
  };
}

module.exports = {
  buildLocalSeoBaseline,
  buildSearchIntentTerms,
  generateAiSeoFields,
  normalizeAiResult,
  providerOrder,
};
