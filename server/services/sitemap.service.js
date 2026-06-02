function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toIsoDate(value) {
  return value ? new Date(value).toISOString() : new Date().toISOString();
}

function buildUrlXml(item = {}) {
  return `  <url>
    <loc>${escapeXml(item.loc || item.canonicalUrl || item.canonical_url)}</loc>
    <lastmod>${toIsoDate(item.updatedAt || item.publishedAt || item.published_at)}</lastmod>
    <changefreq>${escapeXml(item.changeFrequency || item.change_frequency || "daily")}</changefreq>
    <priority>${Number(item.priority ?? 0.7).toFixed(1)}</priority>
  </url>`;
}

function buildImageUrlXml(item = {}) {
  const images = item.images || (item.image_url ? [item] : []);
  const imageXml = images
    .map(
      (image) => `    <image:image>
      <image:loc>${escapeXml(image.loc || image.image_url || image.cloudinary_secure_url)}</image:loc>
      ${image.caption ? `<image:caption>${escapeXml(image.caption)}</image:caption>` : ""}
      ${image.title ? `<image:title>${escapeXml(image.title)}</image:title>` : ""}
      ${image.license_url || image.license ? `<image:license>${escapeXml(image.license_url || image.license)}</image:license>` : ""}
      ${image.geo_location || image.city || image.country ? `<image:geo_location>${escapeXml(image.geo_location || [image.city, image.country].filter(Boolean).join(", "))}</image:geo_location>` : ""}
    </image:image>`,
    )
    .join("\n");

  return `  <url>
    <loc>${escapeXml(item.loc || item.landingPageUrl || item.landing_page_url || item.canonicalUrl || item.canonical_url || item.image_url)}</loc>
${imageXml}
  </url>`;
}

function buildNewsUrlXml(item = {}) {
  const news = item.news || {};
  return `  <url>
    <loc>${escapeXml(item.loc || item.canonical_url)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(news.publication_name || item.publisher || process.env.SITE_NAME || "News Online")}</news:name>
        <news:language>${escapeXml(news.language || item.language || "en")}</news:language>
      </news:publication>
      <news:publication_date>${toIsoDate(news.publication_date || item.published_at || item.publishedAt || item.createdAt)}</news:publication_date>
      <news:title>${escapeXml(news.title || item.title)}</news:title>
      ${news.keywords || item.meta_keywords?.length ? `<news:keywords>${escapeXml(news.keywords || item.meta_keywords.join(", "))}</news:keywords>` : ""}
    </news:news>
  </url>`;
}

function wrapUrlSet(body, namespaces = "") {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${namespaces}>
${body}
</urlset>
`;
}

function buildSitemapXml(items = []) {
  return wrapUrlSet(items.map(buildUrlXml).join("\n"));
}

function buildImageSitemapXml(items = []) {
  return wrapUrlSet(items.map(buildImageUrlXml).join("\n"), ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"');
}

function buildNewsSitemapXml(items = []) {
  return wrapUrlSet(items.map(buildNewsUrlXml).join("\n"), ' xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"');
}

function buildSitemapIndexXml(sitemaps = []) {
  const body = sitemaps
    .map(
      (sitemap) => `  <sitemap>
    <loc>${escapeXml(sitemap.loc)}</loc>
    <lastmod>${toIsoDate(sitemap.lastmod)}</lastmod>
  </sitemap>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</sitemapindex>
`;
}

function absolutize(siteUrl = "", value = "") {
  if (/^https?:\/\//i.test(value)) return value;
  return `${String(siteUrl).replace(/\/$/, "")}/${String(value).replace(/^\//, "")}`;
}

function buildSitemap(items = []) {
  const hasImages = items.some((item) => item.images?.length || item.image_url);
  return hasImages ? buildImageSitemapXml(items) : buildSitemapXml(items);
}

function buildSitemapIndex(sitemaps = [], siteUrl = process.env.SITE_URL || "") {
  return buildSitemapIndexXml(
    sitemaps.map((sitemap) =>
      typeof sitemap === "string" ? { loc: absolutize(siteUrl, sitemap) } : { ...sitemap, loc: absolutize(siteUrl, sitemap.loc) },
    ),
  );
}

function buildRobotsTxt({ siteUrl = process.env.SITE_URL || "", sitemapUrls = [], disallow = [] } = {}) {
  const lines = ["User-agent: *"];
  for (const path of disallow) lines.push(`Disallow: ${path}`);
  lines.push("Allow: /");
  for (const sitemap of sitemapUrls) lines.push(`Sitemap: ${absolutize(siteUrl, sitemap)}`);
  return `${lines.join("\n")}\n`;
}

function buildRssFeed({ title = process.env.SITE_NAME || "News Online", siteUrl = process.env.SITE_URL || "", description = "", items = [] } = {}) {
  const itemXml = items
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.url || item.loc || item.canonical_url)}</link>
      <guid>${escapeXml(item.url || item.loc || item.canonical_url)}</guid>
      <pubDate>${new Date(item.published_at || item.publishedAt || item.createdAt || Date.now()).toUTCString()}</pubDate>
      ${item.description || item.summary ? `<description>${escapeXml(item.description || item.summary)}</description>` : ""}
    </item>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml(description || title)}</description>
${itemXml}
  </channel>
</rss>
`;
}

function buildAtomFeed({ title = process.env.SITE_NAME || "News Online", siteUrl = process.env.SITE_URL || "", items = [] } = {}) {
  const updated = new Date(items[0]?.updatedAt || items[0]?.published_at || Date.now()).toISOString();
  const itemXml = items
    .map(
      (item) => `  <entry>
    <title>${escapeXml(item.title)}</title>
    <link href="${escapeXml(item.url || item.loc || item.canonical_url)}"/>
    <id>${escapeXml(item.url || item.loc || item.canonical_url)}</id>
    <updated>${toIsoDate(item.updatedAt || item.published_at)}</updated>
    ${item.description || item.summary ? `<summary>${escapeXml(item.description || item.summary)}</summary>` : ""}
  </entry>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(title)}</title>
  <link href="${escapeXml(siteUrl)}"/>
  <id>${escapeXml(siteUrl)}</id>
  <updated>${updated}</updated>
${itemXml}
</feed>
`;
}

module.exports = {
  buildAtomFeed,
  buildImageSitemapXml,
  buildNewsSitemapXml,
  buildRobotsTxt,
  buildRssFeed,
  buildSitemap,
  buildSitemapIndex,
  buildSitemapIndexXml,
  buildSitemapXml,
  escapeXml,
};
