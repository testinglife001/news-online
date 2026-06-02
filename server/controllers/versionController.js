const ContentVersion = require("../models/ContentVersion");
const Report = require("../models/Report");
const News = require("../models/News");

exports.getVersions = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 30,
      contentType,
      contentId,
      action,
      search,
    } = req.query;

    const filter = {};
    if (contentType) filter.contentType = contentType;
    if (contentId) filter.contentId = contentId;
    if (action) filter.action = action;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));
    const skip = (pageNum - 1) * limitNum;

    let totalFilter = { ...filter };
    if (search) {
      const matchedReportIds = await Report.find({
        title: { $regex: search, $options: "i" },
      })
        .select("_id")
        .lean()
        .then((r) => r.map((x) => x._id));

      const matchedNewsIds = await News.find({
        title: { $regex: search, $options: "i" },
      })
        .select("_id")
        .lean()
        .then((n) => n.map((x) => x._id));

      totalFilter.contentId = { $in: [...matchedReportIds, ...matchedNewsIds] };
      if (contentId) delete totalFilter.contentId;
    }

    const [versions, total] = await Promise.all([
      ContentVersion.find(totalFilter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      ContentVersion.countDocuments(totalFilter),
    ]);

    const contentTypeMap = { report: "Report", news: "News" };

    const reportsIds = versions
      .filter((v) => v.contentType === "report")
      .map((v) => v.contentId);
    const newsIds = versions
      .filter((v) => v.contentType === "news")
      .map((v) => v.contentId);

    const [reports, allNews] = await Promise.all([
      Report.find({ _id: { $in: reportsIds } })
        .select("title slug")
        .lean(),
      News.find({ _id: { $in: newsIds } })
        .select("title slug")
        .lean(),
    ]);

    const titleMap = {};
    const slugMap = {};
    reports.forEach((r) => {
      titleMap[`report-${r._id}`] = r.title;
      slugMap[`report-${r._id}`] = r.slug;
    });
    allNews.forEach((n) => {
      titleMap[`news-${n._id}`] = n.title;
      slugMap[`news-${n._id}`] = n.slug;
    });

    const enriched = versions.map((v) => ({
      ...v,
      contentTitle:
        titleMap[`${v.contentType}-${v.contentId}`] || "Deleted content",
      contentSlug: slugMap[`${v.contentType}-${v.contentId}`] || null,
      contentTypeLabel: contentTypeMap[v.contentType] || v.contentType,
    }));

    res.json({
      data: enriched,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error("getVersions error:", err);
    res.status(500).json({ message: "Failed to load version history." });
  }
};

exports.rollbackGlobal = async (req, res) => {
  try {
    const { versionId } = req.params;
    const version = await ContentVersion.findById(versionId);
    if (!version)
      return res.status(404).json({ message: "Version not found." });

    const Model = version.contentType === "report" ? Report : News;
    const doc = await Model.findById(version.contentId);
    if (!doc)
      return res.status(404).json({ message: "Content not found." });

    const versioning = require("../utils/versioning");
    const beforeSnapshot = versioning.pickVersionSnapshot(doc.toObject());

    Object.assign(doc, version.snapshot);
    await doc.save();

    await versioning.createContentVersion({
      contentType: version.contentType,
      contentId: version.contentId,
      action: "rollback",
      actor: req.userInfo
        ? { id: req.userInfo._id, name: req.userInfo.name, role: req.userInfo.role }
        : { id: null, name: "System", role: "system" },
      note: `Rolled back to version ${version.version}`,
      source: "rollback",
      beforeSnapshot,
      afterSnapshot: versioning.pickVersionSnapshot(doc.toObject()),
    });

    const entry = {
      type: "rollback",
      message: `${version.contentType === "report" ? "Report" : "News"} rolled back to version ${version.version}`,
      contentId: version.contentId,
      contentType: version.contentType,
      actor: req.userInfo?.name || "System",
    };

    try {
      const OperationalEvent = require("../models/OperationalEvent");
      await OperationalEvent.create(entry);
    } catch (_) {}

    res.json({ message: "Rollback successful", data: doc });
  } catch (err) {
    console.error("rollbackGlobal error:", err);
    res.status(500).json({ message: "Rollback failed." });
  }
};
