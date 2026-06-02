#!/usr/bin/env node

const { submitIndexNow } = require("../server/services/indexNow.service");

function parseArgs(argv) {
  const args = {
    baseUrl: process.env.SITE_URL || process.env.BASE_URL || process.env.PUBLIC_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL || "",
    urls: [],
    sitemap: "",
    dryRun: false,
    timeoutMs: Number(process.env.INDEXING_REQUEST_TIMEOUT_MS || 5000),
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") args.help = true;
    if (arg === "--base-url") args.baseUrl = argv[index + 1] || "";
    if (arg === "--url") args.urls.push(argv[index + 1]);
    if (arg === "--urls") args.urls.push(...String(argv[index + 1] || "").split(","));
    if (arg === "--sitemap") args.sitemap = argv[index + 1] || "";
    if (arg === "--dry-run") args.dryRun = true;
    if (arg === "--timeout-ms") args.timeoutMs = Number(argv[index + 1] || args.timeoutMs);
  }

  return args;
}

function usage() {
  console.log(`Usage:
  npm run submit:indexnow -- --url https://example.com/news/story
  npm run submit:indexnow -- --urls https://example.com,https://example.com/sitemap.xml
  npm run submit:indexnow -- --base-url https://example.com --sitemap https://example.com/sitemap.xml
  npm run submit:indexnow -- --url https://example.com --dry-run

Requires:
  INDEXNOW_HOST=example.com
  INDEXNOW_KEY=your-key
  INDEXNOW_KEY_LOCATION=https://example.com/indexnow-key.txt
`);
}

function normalizeUrlList(urls = []) {
  return [...new Set(urls.map((url) => String(url || "").trim()).filter(Boolean))];
}

async function urlsFromSitemap(sitemapUrl, timeoutMs) {
  if (!sitemapUrl) return [];

  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(sitemapUrl, { signal: controller.signal });
    if (!response.ok) throw new Error(`${sitemapUrl} returned HTTP ${response.status}`);
    const xml = await response.text();
    return [...xml.matchAll(/<loc>(.*?)<\/loc>/gi)].map((match) => match[1].trim());
  } finally {
    clearTimeout(id);
  }
}

async function main(args) {
  const baseUrl = String(args.baseUrl || "").replace(/\/$/, "");
  const sitemap = args.sitemap || (baseUrl ? `${baseUrl}/sitemap.xml` : "");
  const sitemapUrls = args.sitemap ? await urlsFromSitemap(sitemap, args.timeoutMs) : [];
  const urls = normalizeUrlList([...args.urls, ...sitemapUrls]);

  if (!urls.length && baseUrl) urls.push(baseUrl);
  if (!urls.length) throw new Error("Provide --url, --urls, --sitemap, or --base-url");

  if (args.dryRun) {
    console.log("IndexNow dry run URLs:");
    urls.forEach((url) => console.log(`- ${url}`));
    return;
  }

  const result = await submitIndexNow(urls, { siteUrl: baseUrl, timeoutMs: args.timeoutMs });
  if (!result.ok) {
    console.error("IndexNow submission failed or was skipped:", result.message || result);
    process.exit(1);
  }

  console.log(`IndexNow submitted ${result.urlList.length} URL(s).`);
  result.results.forEach((entry) => {
    console.log(`- ${entry.statusCode || "error"} ${entry.endpoint}`);
  });
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  usage();
  process.exit(0);
}

main(args).catch((error) => {
  console.error("IndexNow submission failed:", error.message);
  process.exit(1);
});
