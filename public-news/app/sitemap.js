import { site } from "@/lib/site";
import { getCategories, getContentList, getNewsList, getReportsList } from "@/lib/api";

export default async function sitemap() {
  const baseUrl = site.url;

  const staticPages = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/home`, lastModified: new Date(), changeFrequency: "hourly", priority: 0.9 },
    { url: `${baseUrl}/news`, lastModified: new Date(), changeFrequency: "hourly", priority: 0.8 },
    { url: `${baseUrl}/reports`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/contents`, lastModified: new Date(), changeFrequency: "daily", priority: 0.7 },
    { url: `${baseUrl}/category`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.5 },
    { url: `${baseUrl}/tags`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.5 },
    { url: `${baseUrl}/videos`, lastModified: new Date(), changeFrequency: "daily", priority: 0.7 },
  ];

  try {
    const [news, reports, contentData, categories] = await Promise.all([
      getNewsList(),
      getReportsList(),
      getContentList(),
      getCategories(),
    ]);

    const newsPages = (Array.isArray(news) ? news : []).map((item) => ({
      url: `${baseUrl}/news/${item.slug}`,
      lastModified: new Date(item.updated_at || item.published_at || item.createdAt || Date.now()),
      changeFrequency: "daily",
      priority: 0.7,
    }));

    const reportPages = (Array.isArray(reports) ? reports : []).map((item) => ({
      url: `${baseUrl}/reports/${item.slug}`,
      lastModified: new Date(item.updated_at || item.published_at || item.createdAt || Date.now()),
      changeFrequency: "daily",
      priority: 0.7,
    }));

    const contentPages = (Array.isArray(contentData) ? contentData : []).map((item) => ({
      url: `${baseUrl}/contents/${item.slug}`,
      lastModified: new Date(item.updated_at || item.published_at || item.createdAt || Date.now()),
      changeFrequency: "daily",
      priority: 0.6,
    }));

    const catList = Array.isArray(categories) ? categories : categories?.data || [];
    const categoryPages = catList.map((cat) => ({
      url: `${baseUrl}/category/${cat.slug || cat.name}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.4,
    }));

    return [...staticPages, ...newsPages, ...reportPages, ...contentPages, ...categoryPages];
  } catch {
    return staticPages;
  }
}
