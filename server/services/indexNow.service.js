const axios = require("axios");
const winston = require("winston");

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});

function uniqueUrls(urls = []) {
  const list = Array.isArray(urls) ? urls : [urls];
  return [...new Set(list.map((url) => String(url || "").trim()).filter(Boolean))];
}

function siteUrl() {
  return String(process.env.SITE_URL || process.env.BASE_URL || process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
}

function hostFromUrl(value) {
  try {
    return new URL(value).host;
  } catch {
    return "";
  }
}

function buildIndexNowPayload(urls = [], options = {}) {
  const urlList = uniqueUrls(urls);
  const base = options.siteUrl || siteUrl() || urlList.find(Boolean) || "";
  const host = options.host || process.env.INDEXNOW_HOST || hostFromUrl(base);
  const key = options.key || process.env.INDEXNOW_KEY;
  const keyLocation = options.keyLocation || process.env.INDEXNOW_KEY_LOCATION || (host && key ? `https://${host}/${key}.txt` : undefined);

  return {
    host,
    key,
    keyLocation,
    urlList,
  };
}

async function postIndexNow(endpoint, payload, options = {}) {
  try {
    const response = await axios.post(endpoint, payload, {
      timeout: Number(options.timeoutMs || process.env.INDEXING_REQUEST_TIMEOUT_MS || 5000),
      headers: { "Content-Type": "application/json" },
      validateStatus: () => true,
    });

    const result = {
      endpoint,
      ok: response.status >= 200 && response.status < 300,
      statusCode: response.status,
      body: response.data,
    };
    logger.info("IndexNow submission completed", result);
    return result;
  } catch (error) {
    const result = { endpoint, ok: false, error: error.message };
    logger.error("IndexNow submission failed", result);
    return result;
  }
}

async function submitIndexNow(urls = [], options = {}) {
  const payload = buildIndexNowPayload(urls, options);

  if (!payload.urlList.length) {
    return { ok: false, skipped: true, message: "No URLs supplied", payload };
  }
  if (!payload.host || !payload.key) {
    return {
      ok: false,
      skipped: true,
      message: "INDEXNOW_HOST or SITE_URL/BASE_URL and INDEXNOW_KEY are required",
      payload,
    };
  }

  const endpoints = options.endpoints || [
    options.endpoint || process.env.INDEXNOW_ENDPOINT || "https://api.indexnow.org/indexnow",
    options.bingEndpoint || process.env.BING_INDEXNOW_ENDPOINT || "https://www.bing.com/indexnow",
  ];

  const results = [];
  for (const endpoint of [...new Set(endpoints.filter(Boolean))]) {
    results.push(await postIndexNow(endpoint, payload, options));
  }

  return {
    ok: results.some((result) => result.ok),
    engine: "indexnow",
    urlList: payload.urlList,
    payload,
    results,
    notify: {
      bing: true,
      yahoo: true,
      yandex: true,
      google: "indirect via sitemap and crawl signals",
    },
  };
}

function canonicalUrlForResource(resource = {}) {
  return (
    resource.canonical_url ||
    resource.canonicalUrl ||
    resource.landing_page_url ||
    resource.url ||
    resource.og_url ||
    resource.image_sitemap_url
  );
}

async function submitPublishedResource(resource = {}, options = {}) {
  const status = resource.status;
  const isPublished = status ? status === "published" : resource.is_public !== false && resource.allow_indexing !== false;
  const shouldSubmit = resource.indexnow_submit !== false && isPublished;
  const url = canonicalUrlForResource(resource);

  if (!shouldSubmit || !url) {
    return {
      ok: false,
      skipped: true,
      message: "Resource is not published/indexable or has no canonical URL",
      url,
    };
  }

  return submitIndexNow([url], options);
}

class IndexNowService {
  async submitUrl(url, key = process.env.INDEXNOW_KEY, options = {}) {
    console.log("[INDEXNOW][submitUrl]", url);
    return submitIndexNow([url], { ...options, key });
  }
}

module.exports = {
  IndexNowService,
  buildIndexNowPayload,
  canonicalUrlForResource,
  submitIndexNow,
  submitPublishedResource,
  uniqueUrls,
};
module.exports.indexNowService = new IndexNowService();
