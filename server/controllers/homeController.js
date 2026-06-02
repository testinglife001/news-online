// 📁 controllers/homeController.js
const mongoose = require("mongoose");
const Report = require("../models/Report");
const News = require("../models/News");
const HomeSection = require("../models/HomeSection");
const Category = require("../models/Category");

const escapeRegex = (value = "") => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* ==========================================
   BREAKING NEWS STRIP
========================================== */
exports.getBreaking = async (req, res) => {
  const breaking = await Report.find({
    status: "published",
    isBreaking: true
  })
    .select("title slug heroImage location publishedAt")
    .sort({ publishedAt: -1 })
    .limit(5);

  res.json({ breaking });
};

/* ==========================================
   LIVE BLOG STORIES
========================================== */
exports.getLive = async (req, res) => {
  const live = await Report.find({
    status: "published",
    isLive: true
  })
    .select("title slug heroImage liveUpdates location")
    .sort({ updatedAt: -1 });

  res.json({ live });
};

/* ==========================================
   HERO STORY
========================================== */
exports.getHero = async (req, res) => {
  const hero = await Report.findOne({
    status: "published",
    isHero: true
  }).sort({ publishedAt: -1 });

  res.json(hero);
};

/* ==========================================
   TOP STORIES
========================================== */
exports.getTopStories = async (req, res) => {
  const stories = await Report.find({
    status: "published",
    isTopStory: true
  })
    .limit(6)
    .sort({ publishedAt: -1 });

  res.json(stories);
};

/* ==========================================
   CATEGORY SECTION (BBC STYLE)
========================================== */
exports.getSection = async (req, res) => {
  const rawCategory = String(req.params.category || "").trim();

  if (!rawCategory) {
    return res.status(400).json({ message: "category is required", data: [] });
  }

  try {
    let categoryId = null;

    if (mongoose.Types.ObjectId.isValid(rawCategory)) {
      categoryId = rawCategory;
    } else {
      const normalized = rawCategory.toLowerCase();
      const categoryDoc = await Category.findOne({
        $or: [
          { slug: normalized },
          { name: { $regex: `^${escapeRegex(rawCategory)}$`, $options: "i" } }
        ]
      }).select("_id");

      if (categoryDoc?._id) categoryId = categoryDoc._id;
    }

    if (categoryId) {
      const data = await Report.find({
        status: "published",
        category: categoryId
      })
        .limit(8)
        .sort({ publishedAt: -1 })
        .populate("category");

      return res.json(data);
    }

    const section = await HomeSection.findOne({
      key: rawCategory.toLowerCase(),
      isActive: true
    }).lean();

    if (section?.items?.length) {
      const reportIds = section.items
        .filter((item) => item?.refType === "Report" && item?.refId)
        .map((item) => item.refId);
      const newsIds = section.items
        .filter((item) => item?.refType === "News" && item?.refId)
        .map((item) => item.refId);

      if (!reportIds.length && !newsIds.length) return res.json([]);

      const orderedIds = section.items.map((item) => `${item.refType}:${item.refId}`);
      const [reports, news] = await Promise.all([
        Report.find({
          _id: { $in: reportIds },
          status: "published"
        }).populate("category"),
        News.find({
          _id: { $in: newsIds },
          status: "published"
        }).populate("category")
      ]);

      const combined = [
        ...reports.map((item) => ({ ...item.toObject(), refType: "Report" })),
        ...news.map((item) => ({ ...item.toObject(), refType: "News" }))
      ];

      combined.sort(
        (a, b) =>
          orderedIds.indexOf(`${a.refType}:${a._id}`) -
          orderedIds.indexOf(`${b.refType}:${b._id}`)
      );

      return res.json(combined.slice(0, 8));
    }

    return res.json([]);
  } catch (error) {
    console.error("getSection failed", {
      category: rawCategory,
      message: error.message
    });
    return res.status(500).json({ message: "Failed to load section" });
  }
};

/* ==========================================
   FULL HOMEPAGE FEED
========================================== */
exports.getHomeFeed = async (req, res) => {
  const [hero, breaking, live, top] = await Promise.all([
    Report.findOne({ status: "published", isHero: true }),
    Report.find({ status: "published", isBreaking: true }).limit(5),
    Report.find({ status: "published", isLive: true }).limit(3),
    Report.find({ status: "published", isTopStory: true }).limit(6)
  ]);

  res.json({
    hero,
    breaking,
    live,
    top
  });
};
