#!/usr/bin/env node

const { runLiveSeoAudit } = require("../server/services/seoMonitoring.service");

function parseArgs(argv) {
  const args = {
    baseUrl: process.env.SEO_AUDIT_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL || process.env.BASE_URL || "",
    paths: [],
    timeoutMs: Number(process.env.SEO_AUDIT_TIMEOUT_MS || 10000),
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") args.help = true;
    if (arg === "--base-url") args.baseUrl = argv[index + 1] || "";
    if (arg === "--paths") {
      args.paths = String(argv[index + 1] || "")
        .split(",")
        .map((routePath) => routePath.trim())
        .filter(Boolean);
    }
    if (arg === "--timeout-ms") args.timeoutMs = Number(argv[index + 1] || args.timeoutMs);
  }

  return args;
}

function usage() {
  console.log(`Usage:
  npm run audit:seo:live -- --base-url https://example.com
  npm run audit:seo:live -- --base-url https://example.com --paths /,/news,/sitemap.xml

Checks:
  - deployed HTTPS base URL
  - robots.txt allows crawling and references sitemap.xml
  - sitemap.xml is XML and contains absolute URLs on the same host
  - feed.xml or rss.xml is available
  - HTML pages expose title, meta description, canonical, OG/Twitter tags, JSON-LD, and image alt text
`);
}

async function main(args) {
  const audit = await runLiveSeoAudit({
    baseUrl: args.baseUrl,
    paths: args.paths,
    timeoutMs: args.timeoutMs,
  });

  if (!audit.ok) {
    console.error(`Live SEO audit failed for ${audit.baseUrl}`);
    audit.failures.forEach((failure) => console.error(`- ${failure}`));
    process.exit(1);
  }

  console.log(`Live SEO audit passed for ${audit.baseUrl}`);
  audit.results.forEach((result) => console.log(`- ${result.status || "error"} ${result.url}`));
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  usage();
  process.exit(0);
}

main(args).catch((error) => {
  console.error("Live SEO audit failed:", error.message);
  process.exit(1);
});
