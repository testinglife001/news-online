const Report = require("../models/Report");
const News = require("../models/News");
const SEOContent = require("../models/content.model");

exports.getByAuthor = async (req, res) => {
  try {
    const { name } = req.params;
    if (!name) return res.status(400).json({ message: "Author name is required" });

    const decoded = decodeURIComponent(name).replace(/-/g, " ");
    const regex = new RegExp(`^${decoded.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");

    const [reports, newsList, contents] = await Promise.all([
      Report.find({ status: "published" }).populate("author", "name bio image").lean(),
      News.find({ status: "published" }).lean(),
      SEOContent.find({ status: "published" }).lean(),
    ]);

    const mapReport = (r) => ({
      ...r,
      kind: "reports",
      authorName: r.author?.name || r.seo?.authorName || "",
      authorBio: r.author?.bio || "",
      authorImage: r.author?.image || "",
    });

    const mapNews = (n) => ({
      ...n,
      kind: "news",
      authorName: n.author?.name || n.seo?.authorName || "",
      authorBio: n.author?.bio || "",
      authorImage: n.author?.avatar || "",
    });

    const mapContent = (c) => ({
      ...c,
      kind: "contents",
      authorName: c.author || c.seo?.authorName || "",
      authorBio: c.author_bio || "",
      authorImage: "",
    });

    const all = [
      ...reports.map(mapReport),
      ...newsList.map(mapNews),
      ...contents.map(mapContent),
    ]
      .filter((item) => item.authorName && regex.test(item.authorName.trim()))
      .sort(
        (a, b) =>
          new Date(b.publishedAt || b.createdAt || 0) -
          new Date(a.publishedAt || a.createdAt || 0)
      );

    const authorInfo = all.length > 0 ? {
      name: all[0].authorName,
      bio: all[0].authorBio,
      image: all[0].authorImage,
      articleCount: all.length,
    } : { name: decoded, bio: "", image: "", articleCount: 0 };

    res.json({ success: true, data: all, author: authorInfo, count: all.length });
  } catch (error) {
    console.error("Get by author error:", error);
    res.status(500).json({ message: "Failed to fetch author articles" });
  }
};
