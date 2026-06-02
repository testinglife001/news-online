const fs = require("fs");
const path = require("path");
const winston = require("winston");

const HISTORY_LIMIT = Number(process.env.SEO_MONITOR_HISTORY_LIMIT || 20);
const HISTORY_FILE = process.env.SEO_MONITOR_HISTORY_FILE || path.join(__dirname, "..", "data", "seo-audit-history.json");
const DEFAULT_PATHS = ["/", "/robots.txt", "/sitemap.xml", "/feed.xml"];

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeBaseUrl(value) {
  const raw = String(value || process.env.SEO_AUDIT_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || process.env.BASE_URL || process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
  if (!raw) throw new Error("Missing SEO audit base URL. Set SEO_AUDIT_BASE_URL, SITE_URL, BASE_URL, or pass baseUrl.");

  const parsed = new URL(raw);
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") {
    throw new Error(`SEO audit base URL must use HTTPS in production: ${raw}`);
  }
  return parsed.origin;
}

function absoluteUrl(baseUrl, routePath) {
  return new URL(routePath, baseUrl).toString();
}

async function fetchText(url, timeoutMs) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": "NewsOnlineSEOAudit/1.0" },
    });
    const text = await response.text();
    return {
      url,
      status: response.status,
      ok: response.ok,
      contentType: response.headers.get("content-type") || "",
      text,
    };
  } finally {
    clearTimeout(id);
  }
}

function pushFailure(condition, failures, message) {
  if (!condition) failures.push(message);
}

function checkRobots(result, baseUrl, failures) {
  pushFailure(result.ok, failures, `${result.url} returned HTTP ${result.status}`);
  pushFailure(/User-agent:\s*\*/i.test(result.text), failures, "robots.txt is missing User-agent: *");
  pushFailure(/Allow:\s*\//i.test(result.text), failures, "robots.txt is missing Allow: /");
  pushFailure(new RegExp(`Sitemap:\\s*${escapeRegex(baseUrl)}/sitemap\\.xml`, "i").test(result.text), failures, "robots.txt is missing the canonical sitemap URL");
}

function checkSitemap(result, baseUrl, failures) {
  pushFailure(result.ok, failures, `${result.url} returned HTTP ${result.status}`);
  pushFailure(/xml/i.test(result.contentType) || /^<\?xml/.test(result.text.trim()), failures, "sitemap.xml is not served as XML");

  const urls = [...result.text.matchAll(/<loc>(.*?)<\/loc>/gi)].map((match) => match[1].trim());
  pushFailure(urls.length > 0, failures, "sitemap.xml has no <loc> URLs");

  const offHost = urls.filter((url) => !url.startsWith(baseUrl));
  pushFailure(offHost.length === 0, failures, `sitemap.xml contains off-host URLs: ${offHost.slice(0, 3).join(", ")}`);
}

function checkFeed(result, failures) {
  pushFailure(result.ok, failures, `${result.url} returned HTTP ${result.status}`);
  pushFailure(/xml|rss|atom/i.test(result.contentType) || /<(rss|feed)\b/i.test(result.text), failures, "feed endpoint is not RSS/Atom XML");
}

function checkHtmlPage(result, baseUrl, failures) {
  pushFailure(result.ok, failures, `${result.url} returned HTTP ${result.status}`);
  pushFailure(/html/i.test(result.contentType), failures, `${result.url} is not served as HTML`);
  pushFailure(/<title>[^<]{8,}<\/title>/i.test(result.text), failures, `${result.url} is missing a useful <title>`);
  pushFailure(/<meta\s+name=["']description["']\s+content=["'][^"']{40,}["']/i.test(result.text), failures, `${result.url} is missing a useful meta description`);
  pushFailure(/<link\s+rel=["']canonical["']\s+href=["']https?:\/\//i.test(result.text), failures, `${result.url} is missing an absolute canonical link`);
  pushFailure(/<meta\s+property=["']og:title["']/i.test(result.text), failures, `${result.url} is missing og:title`);
  pushFailure(/<meta\s+property=["']og:description["']/i.test(result.text), failures, `${result.url} is missing og:description`);
  pushFailure(/<meta\s+name=["']twitter:card["']/i.test(result.text), failures, `${result.url} is missing twitter:card`);
  pushFailure(/<script\s+type=["']application\/ld\+json["']/i.test(result.text), failures, `${result.url} is missing JSON-LD`);

  const images = [...result.text.matchAll(/<img\b[^>]*>/gi)].map((match) => match[0]);
  const missingAlt = images.filter((tag) => !/\salt=["'][^"']+["']/i.test(tag));
  pushFailure(missingAlt.length === 0, failures, `${result.url} has ${missingAlt.length} image(s) without descriptive alt text`);

  const canonical = result.text.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i)?.[1];
  if (canonical) pushFailure(canonical.startsWith(baseUrl), failures, `${result.url} canonical is off-host: ${canonical}`);
}

async function runLiveSeoAudit(options = {}) {
  const startedAt = new Date();
  const baseUrl = normalizeBaseUrl(options.baseUrl);
  const timeoutMs = Number(options.timeoutMs || process.env.SEO_AUDIT_TIMEOUT_MS || 10000);
  const paths = [...new Set(options.paths?.length ? options.paths : DEFAULT_PATHS)];
  const failures = [];
  const results = [];

  for (const routePath of paths) {
    try {
      const result = await fetchText(absoluteUrl(baseUrl, routePath), timeoutMs);
      results.push({
        path: new URL(result.url).pathname,
        url: result.url,
        status: result.status,
        ok: result.ok,
        contentType: result.contentType,
      });

      const pathname = new URL(result.url).pathname;
      if (pathname === "/robots.txt") checkRobots(result, baseUrl, failures);
      else if (pathname === "/sitemap.xml") checkSitemap(result, baseUrl, failures);
      else if (["/feed.xml", "/rss.xml", "/atom.xml"].includes(pathname)) checkFeed(result, failures);
      else checkHtmlPage(result, baseUrl, failures);
    } catch (error) {
      failures.push(`${routePath} audit failed: ${error.message}`);
      results.push({ path: routePath, url: absoluteUrl(baseUrl, routePath), ok: false, error: error.message });
    }
  }

  const endedAt = new Date();
  const audit = {
    id: endedAt.toISOString(),
    baseUrl,
    ok: failures.length === 0,
    status: failures.length === 0 ? "healthy" : "failed",
    startedAt: startedAt.toISOString(),
    endedAt: endedAt.toISOString(),
    durationMs: endedAt.getTime() - startedAt.getTime(),
    checkedPaths: paths,
    failureCount: failures.length,
    failures,
    results,
  };

  await saveSeoAuditResult(audit);
  logger.info("SEO live audit completed", {
    baseUrl: audit.baseUrl,
    status: audit.status,
    failureCount: audit.failureCount,
    durationMs: audit.durationMs,
  });
  return audit;
}

function readHistory() {
  try {
    return JSON.parse(fs.readFileSync(HISTORY_FILE, "utf8"));
  } catch {
    return [];
  }
}

async function saveSeoAuditResult(audit) {
  const dir = path.dirname(HISTORY_FILE);
  await fs.promises.mkdir(dir, { recursive: true });
  const history = [audit, ...readHistory()].slice(0, HISTORY_LIMIT);
  await fs.promises.writeFile(HISTORY_FILE, JSON.stringify(history, null, 2));
  return history;
}

function getSeoAuditHistory(limit = HISTORY_LIMIT) {
  return readHistory().slice(0, Number(limit || HISTORY_LIMIT));
}

function getSeoHealthStatus() {
  const history = getSeoAuditHistory();
  const latest = history[0] || null;
  return {
    configured: Boolean(process.env.SEO_AUDIT_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || process.env.BASE_URL || process.env.PUBLIC_BASE_URL),
    monitorEnabled: process.env.SEO_MONITOR_ENABLED === "true",
    baseUrl: latest?.baseUrl || null,
    status: latest?.status || "unknown",
    ok: latest?.ok || false,
    latest,
    historyCount: history.length,
  };
}

module.exports = {
  DEFAULT_PATHS,
  getSeoAuditHistory,
  getSeoHealthStatus,
  runLiveSeoAudit,
};
