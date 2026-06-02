import { site } from "@/lib/site";
import { getContentList, getNewsList, getReportsList } from "@/lib/api";
import { getItemHref } from "@/lib/utils";

function escapeXml(text) {
  if (!text) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildRss(items) {
  const baseUrl = site.url;

  const itemXml = items
    .map(
      (item) => `
    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${baseUrl}${getItemHref(item)}</link>
      <guid isPermaLink="true">${baseUrl}${getItemHref(item)}</guid>
      <description>${escapeXml(item.summary || item.excerpt || item.meta_description || "")}</description>
      <pubDate>${new Date(item.published_at || item.publishedAt || item.publishDate || item.createdAt || Date.now()).toUTCString()}</pubDate>
      <author>${escapeXml(item.author?.name || item.author || "")}</author>
      <category>${escapeXml(item.category?.name || item.kind || "")}</category>
    </item>`
    )
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(site.name || site.title || "News Online")}</title>
    <link>${baseUrl}</link>
    <description>Latest news, reports, and articles</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${baseUrl}/feed.xml" rel="self" type="application/rss+xml"/>
    ${itemXml}
  </channel>
</rss>`;
}

export async function GET() {
  try {
    const [news, reports, contents] = await Promise.all([getNewsList(), getReportsList(), getContentList()]);

    const allItems = [
      ...(Array.isArray(news) ? news.map((i) => ({ ...i, kind: "news" })) : []),
      ...(Array.isArray(reports) ? reports.map((i) => ({ ...i, kind: "reports" })) : []),
      ...(Array.isArray(contents) ? contents.map((i) => ({ ...i, kind: "contents" })) : []),
    ]
      .sort(
        (a, b) =>
          new Date(b.published_at || b.publishedAt || b.createdAt || 0) -
          new Date(a.published_at || a.publishedAt || a.createdAt || 0)
      )
      .slice(0, 50);

    const xml = buildRss(allItems);

    return new Response(xml, {
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch {
    return new Response("<rss version='2.0'><channel><title>Feed</title><link>/</link><description>Feed temporarily unavailable</description></channel></rss>", {
      headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
    });
  }
}
