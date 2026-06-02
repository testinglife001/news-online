const Report = require("../models/Report");
const News = require("../models/News");
const { Content: SEOContent } = require("../models/content.model");
const Comment = require("../models/Comment");
const Newsletter = require("../models/Newsletter");
const MediaAsset = require("../models/MediaAsset");
const User = require("../models/User");

exports.stats = async (req, res) => {
  try {
    const isAdmin = req.userInfo?.role === "admin";
    const authorFilter = !isAdmin ? { author: req.userInfo._id } : {};
    const authorNameFilter = !isAdmin ? { "author.name": req.userInfo.name } : {};

    const [
      reportStats,
      reportTrending,
      newsStats,
      newsTrending,
      contentCount,
      commentCounts,
      newsletterCount,
      mediaCount,
      userCounts,
      todayViews,
    ] = await Promise.all([
      Report.aggregate([
        { $match: { ...authorFilter, status: { $in: ["approved", "published"] } } },
        { $group: { _id: null, total: { $sum: 1 }, views: { $sum: "$views" } } },
      ]),
      Report.find({ ...authorFilter, status: { $in: ["approved", "published"] } })
        .sort({ views: -1 })
        .limit(5)
        .select("title slug views category publishedAt")
        .populate("category", "name")
        .lean(),
      News.aggregate([
        { $match: { ...authorNameFilter, status: "approved" } },
        { $group: { _id: null, total: { $sum: 1 }, views: { $sum: "$views" } } },
      ]),
      News.find({ ...authorNameFilter, status: "approved" })
        .sort({ views: -1 })
        .limit(5)
        .select("title slug views category publishedAt")
        .lean(),
      SEOContent.countDocuments({ status: "published" }),
      Comment.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Newsletter.countDocuments({ status: "subscribed" }),
      MediaAsset.countDocuments({}),
      User.aggregate([
        { $group: { _id: "$role", count: { $sum: 1 } } },
      ]),
      Report.aggregate([
        { $match: { updatedAt: { $gte: new Date(Date.now() - 86400000) } } },
        { $group: { _id: null, views: { $sum: "$views" } } },
      ]),
    ]);

    const reportData = reportStats[0] || { total: 0, views: 0 };
    const newsData = newsStats[0] || { total: 0, views: 0 };
    const todayViewsData = todayViews[0] || { views: 0 };

    const commentStatusCounts = {};
    for (const c of commentCounts) {
      commentStatusCounts[c._id] = c.count;
    }

    const userRoleCounts = {};
    for (const u of userCounts) {
      userRoleCounts[u._id] = u.count;
    }

    res.json({
      success: true,
      data: {
        reports: {
          total: reportData.total,
          views: reportData.views,
          trending: reportTrending,
        },
        news: {
          total: newsData.total,
          views: newsData.views,
          trending: newsTrending,
        },
        content: { total: contentCount },
        comments: {
          pending: commentStatusCounts.pending || 0,
          approved: commentStatusCounts.approved || 0,
          rejected: commentStatusCounts.rejected || 0,
          total: (commentStatusCounts.pending || 0) + (commentStatusCounts.approved || 0) + (commentStatusCounts.rejected || 0),
        },
        newsletter: { subscribed: newsletterCount },
        media: { total: mediaCount },
        users: {
          admins: userRoleCounts.admin || 0,
          authors: userRoleCounts.author || 0,
          readers: userRoleCounts.user || 0,
        },
        todayViews: todayViewsData.views,
      },
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({ message: "Failed to fetch dashboard stats" });
  }
};
