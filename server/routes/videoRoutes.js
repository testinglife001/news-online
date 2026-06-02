const router = require("express").Router();
const News = require("../models/News");
const Report = require("../models/Report");

const videoFields =
  "title slug summary videoUrl heroImage publishedAt createdAt readingTime author";

router.get("/", async (req, res) => {
  try {
    const [newsVideos, reportVideos] = await Promise.all([
      News.find({ videoUrl: { $exists: true, $ne: "" } })
        .select(videoFields)
        .sort({ publishedAt: -1 })
        .lean(),
      Report.find({ videoUrl: { $exists: true, $ne: "" } })
        .select(videoFields)
        .sort({ publishedAt: -1 })
        .lean(),
    ]);

    const videos = [
      ...newsVideos.map((v) => ({ ...v, kind: "news" })),
      ...reportVideos.map((v) => ({ ...v, kind: "reports" })),
    ].sort((a, b) => new Date(b.publishedAt || b.createdAt) - new Date(a.publishedAt || a.createdAt));

    res.json(videos);
  } catch (error) {
    console.error("Video list error:", error);
    res.status(500).json({ message: "Failed to fetch videos" });
  }
});

router.get("/:slug", async (req, res) => {
  try {
    const { slug } = req.params;
    let video = await News.findOne({ slug, videoUrl: { $exists: true, $ne: "" } })
      .select("+body")
      .lean();
    let kind = "news";

    if (!video) {
      video = await Report.findOne({ slug, videoUrl: { $exists: true, $ne: "" } })
        .select("+body")
        .lean();
      kind = "reports";
    }

    if (!video) {
      return res.status(404).json({ message: "Video not found" });
    }

    const [relatedNews, relatedReports] = await Promise.all([
      News.find({
        _id: { $ne: video._id },
        videoUrl: { $exists: true, $ne: "" },
      })
        .select(videoFields)
        .sort({ publishedAt: -1 })
        .limit(6)
        .lean(),
      Report.find({
        _id: { $ne: video._id },
        videoUrl: { $exists: true, $ne: "" },
      })
        .select(videoFields)
        .sort({ publishedAt: -1 })
        .limit(6)
        .lean(),
    ]);

    const related = [
      ...relatedNews.map((v) => ({ ...v, kind: "news" })),
      ...relatedReports.map((v) => ({ ...v, kind: "reports" })),
    ]
      .sort(() => Math.random() - 0.5)
      .slice(0, 6);

    res.json({ video: { ...video, kind }, related });
  } catch (error) {
    console.error("Video detail error:", error);
    res.status(500).json({ message: "Failed to fetch video" });
  }
});

module.exports = router;
