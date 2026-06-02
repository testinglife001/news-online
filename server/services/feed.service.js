const { escapeXml } = require("./sitemap.service");

function buildRssFeed(items = [], site = {}) {
  const body = items
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.canonical_url)}</link>
      <guid>${escapeXml(item.canonical_url || item._id)}</guid>
      <pubDate>${new Date(item.published_at || item.createdAt || Date.now()).toUTCString()}</pubDate>
      <description>${escapeXml(item.meta_description || item.summary || item.excerpt)}</description>
    </item>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(site.title || process.env.SITE_NAME || "News Online")}</title>
    <link>${escapeXml(site.url || process.env.SITE_URL || "")}</link>
    <description>${escapeXml(site.description || "Latest news, reports, and articles")}</description>
${body}
  </channel>
</rss>
`;
}

function buildAtomFeed(items = [], site = {}) {
  const updated = new Date(items[0]?.updatedAt || Date.now()).toISOString();
  const body = items
    .map(
      (item) => `  <entry>
    <title>${escapeXml(item.title)}</title>
    <link href="${escapeXml(item.canonical_url)}" />
    <id>${escapeXml(item.canonical_url || item._id)}</id>
    <updated>${new Date(item.updatedAt || item.published_at || Date.now()).toISOString()}</updated>
    <summary>${escapeXml(item.meta_description || item.summary || item.excerpt)}</summary>
  </entry>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(site.title || process.env.SITE_NAME || "News Online")}</title>
  <link href="${escapeXml(site.url || process.env.SITE_URL || "")}" />
  <updated>${updated}</updated>
  <id>${escapeXml(site.url || process.env.SITE_URL || "")}</id>
${body}
</feed>
`;
}

module.exports = {
  buildAtomFeed,
  buildRssFeed,
};
