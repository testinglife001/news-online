const router = require("express").Router();
const Category = require("../models/Category");
const SubCategory = require("../models/SubCategory");
const Tag = require("../models/Tag");
const Report = require("../models/Report");
const News = require("../models/News");

const PUBLIC_STATUSES = ["published"];
const MAX_LIMIT = 60;

const clampLimit = (value) => Math.max(1, Math.min(Number(value || 30), MAX_LIMIT));

const normalizeReport = (report) => ({
  ...report.toObject(),
  source: "Report",
});

const normalizeNews = (news) => ({
  ...news.toObject(),
  source: "News",
});

const sortByDate = (items) =>
  items.sort((a, b) => new Date(b.publishedAt || b.createdAt || 0) - new Date(a.publishedAt || a.createdAt || 0));

const fetchCombinedContent = async ({ reportFilter = {}, newsFilter = {}, limit = 30 }) => {
  const cappedLimit = clampLimit(limit);
  const [reports, news] = await Promise.all([
    Report.find({ status: { $in: PUBLIC_STATUSES }, ...reportFilter })
      .populate("category subCategory tags")
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(cappedLimit),
    News.find({ status: { $in: PUBLIC_STATUSES }, ...newsFilter })
      .populate("category subCategory")
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(cappedLimit),
  ]);

  return sortByDate([...reports.map(normalizeReport), ...news.map(normalizeNews)]).slice(0, cappedLimit);
};

router.get("/category/:slug", async (req, res) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug });
    if (!category) return res.status(404).json({ message: "Category not found" });

    const items = await fetchCombinedContent({
      reportFilter: { category: category._id },
      newsFilter: { category: category._id },
      limit: req.query.limit,
    });

    res.json({ type: "category", title: category.name, slug: category.slug, taxonomy: category, items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load category archive" });
  }
});

router.get("/subcategory/:slug", async (req, res) => {
  try {
    const subCategory = await SubCategory.findOne({ slug: req.params.slug }).populate("category");
    if (!subCategory) return res.status(404).json({ message: "Subcategory not found" });

    const items = await fetchCombinedContent({
      reportFilter: { subCategory: subCategory._id },
      newsFilter: { subCategory: subCategory._id },
      limit: req.query.limit,
    });

    res.json({ type: "subcategory", title: subCategory.name, slug: subCategory.slug, taxonomy: subCategory, items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load subcategory archive" });
  }
});

router.get("/tag/:slug", async (req, res) => {
  try {
    const tag = await Tag.findOne({ slug: req.params.slug });
    if (!tag) return res.status(404).json({ message: "Tag not found" });

    const items = await fetchCombinedContent({
      reportFilter: { tags: tag._id },
      newsFilter: { tags: { $in: [tag.name, tag.slug] } },
      limit: req.query.limit,
    });

    res.json({ type: "tag", title: tag.name, slug: tag.slug, taxonomy: tag, items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load tag archive" });
  }
});

router.get("/search", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    if (!q) return res.json({ type: "search", title: "Search", query: "", items: [], total: 0 });

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = clampLimit(req.query.limit || 20);
    const skip = (page - 1) * limit;

    const searchQuery = q.replace(/[^\w\s\-"]+/g, " ").trim();
    const textQuery = { $text: { $search: searchQuery } };
    const statusFilter = { status: { $in: PUBLIC_STATUSES } };

    const sort = { score: { $meta: "textScore" } };

    const [reports, news] = await Promise.all([
      Report.find({ ...statusFilter, ...textQuery })
        .select({ score: { $meta: "textScore" } })
        .populate("category subCategory tags")
        .sort(sort)
        .skip(skip)
        .limit(limit),
      News.find({ ...statusFilter, ...textQuery })
        .select({ score: { $meta: "textScore" } })
        .populate("category subCategory")
        .sort(sort)
        .skip(skip)
        .limit(limit),
    ]);

    const items = sortByDate([
      ...reports.map(normalizeReport),
      ...news.map(normalizeNews),
    ]);

    const [reportTotal, newsTotal] = await Promise.all([
      Report.countDocuments({ ...statusFilter, ...textQuery }),
      News.countDocuments({ ...statusFilter, ...textQuery }),
    ]);

    const total = reportTotal + newsTotal;

    res.json({
      type: "search",
      title: `Search: ${q}`,
      query: q,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      items,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to search public content" });
  }
});

module.exports = router;
