import { API_BASE_URL } from "./site";

async function getJson(path, fallback) {
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${API_BASE_URL}${path}`, {
      signal: controller.signal,
      next: { revalidate: 60 },
    });
    clearTimeout(id);
    if (!res.ok) return fallback;
    return res.json();
  } catch (error) {
    return fallback;
  }
}

export async function getHomeFeed() {
  return getJson("/api/home/feed", null);
}

export async function getNewsList() {
  return getJson("/api/news/public", []);
}

export async function getNews(slug) {
  return getJson(`/api/news/public/${slug}`, null);
}

export async function getReportsList() {
  return getJson("/api/reports/approved", []);
}

export async function getReport(slug) {
  return getJson(`/api/reports/${slug}`, null);
}

export async function getContentList() {
  const response = await getJson("/api/content?status=published&limit=100", { data: [] });
  return response?.data || response || [];
}

export async function getContent(slug) {
  const response = await getJson(`/api/content/${slug}`, null);
  return response?.data || response;
}

export async function getCategories() {
  return getJson("/api/categories", []);
}

const demoVideos = [
  {
    _id: "vid-1",
    title: "The Future of Technology in 2026",
    summary: "Exploring the latest innovations shaping our world.",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
    duration: "5:34",
    kind: "video",
  },
  {
    _id: "vid-2",
    title: "Climate Change: What You Need to Know",
    summary: "A comprehensive overview of climate science and action.",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
    duration: "8:12",
    kind: "video",
  },
  {
    _id: "vid-3",
    title: "Space Exploration Documentary",
    summary: "Journey through the cosmos and beyond.",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
    duration: "12:45",
    kind: "video",
  },
  {
    _id: "vid-4",
    title: "Global Economy Report 2026",
    summary: "Market trends and economic forecasts.",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
    duration: "6:20",
    kind: "video",
  },
  {
    _id: "vid-5",
    title: "Health & Wellness Guide",
    summary: "Tips for a healthier lifestyle in the modern world.",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
    duration: "4:58",
    kind: "video",
  },
  {
    _id: "vid-6",
    title: "Artificial Intelligence Explained",
    summary: "Understanding AI and its impact on society.",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
    duration: "10:15",
    kind: "video",
  },
  {
    _id: "vid-7",
    title: "World Sports Highlights",
    summary: "Top moments from the global sports scene.",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
    duration: "7:30",
    kind: "video",
  },
  {
    _id: "vid-8",
    title: "Science Breakthroughs of the Year",
    summary: "The most remarkable scientific discoveries.",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
    duration: "9:05",
    kind: "video",
  },
];

export async function getVideos() {
  const apiVideos = await getJson("/api/videos", null);
  if (apiVideos && Array.isArray(apiVideos) && apiVideos.length > 0) {
    return apiVideos.map((v) => ({ ...v, kind: "video" }));
  }
  return demoVideos;
}

export async function getVideoItem(slug) {
  const result = await getJson(`/api/videos/${slug}`, null);
  return result;
}

export async function getVideoItems() {
  const allItems = await getAllPublicItems();
  return allItems.filter(
    (item) => item.videoUrl || item.mediaType === "video" || item.youtubeUrl
  );
}

export async function getAuthorItems(name) {
  const result = await getJson(`/api/public/author/${encodeURIComponent(name)}`, null);
  return result || { data: [], author: { name, bio: "", image: "", articleCount: 0 }, count: 0 };
}

export async function getSubcategoryItems(slug) {
  return getJson(`/api/public/subcategory/${slug}`, null);
}

export async function getTags() {
  return getJson("/api/tags", []);
}

export async function getAllPublicItems() {
  const [news, reports, contents] = await Promise.all([getNewsList(), getReportsList(), getContentList()]);
  return [
    ...(Array.isArray(news) ? news.map((item) => ({ ...item, kind: "news" })) : []),
    ...(Array.isArray(reports) ? reports.map((item) => ({ ...item, kind: "reports" })) : []),
    ...(Array.isArray(contents) ? contents.map((item) => ({ ...item, kind: "contents" })) : [])
  ];
}
