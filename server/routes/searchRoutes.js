const router = require("express").Router();
const Report = require("../models/Report");
const News = require("../models/News");

const PUBLIC_STATUSES = ["published"];

router.get("/quick-search", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    if (!q || q.length < 2) return res.json({ items: [] });

    const limit = Math.min(Number(req.query.limit) || 8, 20);
    const searchQuery = q.replace(/[^\w\s\-"]+/g, " ").trim();
    const textQuery = { $text: { $search: searchQuery } };
    const statusFilter = { status: { $in: PUBLIC_STATUSES } };
    const sort = { score: { $meta: "textScore" } };

    const projection = {
      title: 1,
      slug: 1,
      summary: 1,
      publishedAt: 1,
      "heroImage.cloudinary_secure_url": 1,
      "heroImage.url": 1,
      score: { $meta: "textScore" },
    };

    const [reports, news] = await Promise.all([
      Report.find({ ...statusFilter, ...textQuery }, projection)
        .sort(sort)
        .limit(limit),
      News.find({ ...statusFilter, ...textQuery }, projection)
        .sort(sort)
        .limit(limit),
    ]);

    const items = [
      ...reports.map((r) => ({ ...r.toObject(), kind: "report" })),
      ...news.map((n) => ({ ...n.toObject(), kind: "news" })),
    ].sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, limit);

    res.json({ items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Search failed" });
  }
});

module.exports = router;
