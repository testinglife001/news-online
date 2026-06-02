const http = require("http");
const https = require("https");
const { submitIndexNow: submitIndexNowService } = require("./indexNow.service");

function uniqueUrls(urls = []) {
  const list = Array.isArray(urls) ? urls : [urls];
  return [...new Set(list.map((url) => String(url || "").trim()).filter(Boolean))];
}

function request(method, url, { body, headers = {} } = {}) {
  return new Promise((resolve) => {
    const payload = body == null ? undefined : typeof body === "string" ? body : JSON.stringify(body);
    const client = String(url).startsWith("http://") ? http : https;
    const req = client.request(
      url,
      {
        method,
        headers: {
          ...(payload ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload) } : {}),
          ...headers,
        },
      },
      (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => {
          resolve({
            ok: response.statusCode >= 200 && response.statusCode < 300,
            statusCode: response.statusCode,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      }
    );
    req.on("error", (error) => resolve({ ok: false, error: error.message }));
    req.setTimeout(Number(process.env.INDEXING_REQUEST_TIMEOUT_MS || 5000), () => {
      req.destroy();
      resolve({ ok: false, error: "request timeout" });
    });
    if (payload) req.write(payload);
    req.end();
  });
}

async function submitIndexNow(urls = [], options = {}) {
  return submitIndexNowService(urls, options);
}

async function submitGoogle(urls = [], options = {}) {
  const sitemapUrl = options.sitemapUrl || process.env.GOOGLE_SITEMAP_URL || process.env.SITE_URL && `${process.env.SITE_URL.replace(/\/$/, "")}/sitemap.xml`;
  const endpoint = options.endpoint || process.env.GOOGLE_INDEXING_ENDPOINT;
  if (endpoint) return { engine: "google", ...(await request("POST", endpoint, { body: { urls: uniqueUrls(urls), sitemapUrl } })) };
  if (!sitemapUrl) return { ok: false, skipped: true, engine: "google", message: "GOOGLE_INDEXING_ENDPOINT or SITE_URL is required" };
  return { ok: true, skipped: true, engine: "google", message: "Google direct URL notify requires configured API hook; sitemap is exposed for crawl discovery.", sitemapUrl };
}

async function submitYandex(urls = [], options = {}) {
  const endpoint = options.endpoint || process.env.YANDEX_INDEXING_ENDPOINT;
  const token = options.token || process.env.YANDEX_INDEXING_TOKEN;
  if (!endpoint) return { ok: false, skipped: true, engine: "yandex", message: "YANDEX_INDEXING_ENDPOINT is not configured" };
  return request("POST", endpoint, {
    body: { urls: uniqueUrls(urls) },
    headers: token ? { Authorization: `OAuth ${token}` } : {},
  }).then((result) => ({ engine: "yandex", ...result }));
}

async function submitBaidu(urls = [], options = {}) {
  const endpoint = options.endpoint || process.env.BAIDU_INDEXING_ENDPOINT;
  const token = options.token || process.env.BAIDU_INDEXING_TOKEN;
  if (!endpoint && !token) return { ok: false, skipped: true, engine: "baidu", message: "BAIDU_INDEXING_ENDPOINT or BAIDU_INDEXING_TOKEN is not configured" };
  const target = endpoint || `https://data.zz.baidu.com/urls?site=${encodeURIComponent(process.env.SITE_URL || "")}&token=${encodeURIComponent(token)}`;
  return request("POST", target, {
    body: uniqueUrls(urls).join("\n"),
    headers: { "Content-Type": "text/plain" },
  }).then((result) => ({ engine: "baidu", ...result }));
}

async function submitAllSearchEngines(urls = [], options = {}) {
  const urlList = uniqueUrls(urls);
  const [google, indexnow, yandex, baidu] = await Promise.all([
    submitGoogle(urlList, options.google),
    submitIndexNow(urlList, options.indexnow),
    submitYandex(urlList, options.yandex),
    submitBaidu(urlList, options.baidu),
  ]);

  return {
    ok: [google, indexnow, yandex, baidu].some((result) => result.ok),
    urls: urlList,
    results: {
      google,
      bing: indexnow,
      yahoo: { ...indexnow, engine: "yahoo", note: "Yahoo discovery is covered through Bing IndexNow ingestion." },
      duckduckgo: { ...indexnow, engine: "duckduckgo", note: "DuckDuckGo discovery is covered through Bing/IndexNow ingestion." },
      yandex,
      baidu,
    },
  };
}

module.exports = {
  submitAllSearchEngines,
  submitBaidu,
  submitGoogle,
  submitIndexNow,
  submitYandex,
  uniqueUrls,
};
