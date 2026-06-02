const Report = require("../models/Report");
const Tag = require("../models/Tag");
const ContentVersion = require("../models/ContentVersion");
const { pickVersionSnapshot, createContentVersion } = require("../utils/versioning");
const { normalizeWorkflowStatus, canTransitionStatus } = require("../utils/workflow");
const { toSlug, buildUniqueSlug } = require("../utils/slug");
const { logOperationalEvent } = require("../utils/operationalEvents");
const {
  applyContentSeoPayload,
  normalizeContentSeoPayload,
  readingTime,
} = require("../services/contentSeo.service");

const PUBLIC_STATUSES = ["approved", "published"];

const isObjectId = (value) => /^[a-f\d]{24}$/i.test(String(value || ""));

const normalizeTagInput = (tags) => {
  if (!tags) return [];
  
  let rawItems = [];

  if (Array.isArray(tags)) {
    rawItems = tags;
  } else if (typeof tags === 'string') {
    // Attempt strict JSON parse
    try {
      rawItems = JSON.parse(tags);
      if (!Array.isArray(rawItems)) rawItems = [rawItems];
    } catch (e) {
      // If JSON parse fails, try to parse loose format "[ 'A', 'B' ]"
      // 1. Remove outer brackets
      let content = tags.trim().replace(/^\[/, "").replace(/\]$/, "");
      // 2. Remove quotes around items and split by comma
      rawItems = content.split(',').map(item => item.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    }
  } else {
    rawItems = [tags];
  }

  return rawItems
    .flatMap((item) => {
      if (!item) return [];
      
      if (typeof item === "object") return [item._id || item.id || item.name || item.slug].filter(Boolean);

      const raw = String(item).trim();
      if (!raw) return [];
      if (isObjectId(raw)) return [raw];

      return [raw];
    })
    .filter(Boolean);
};

const resolveTagIds = async (tags) => {
  const values = [...new Set(normalizeTagInput(tags))];
  const ids = [];
  console.log("resolveTagIds values:", values);

  for (const value of values) {
    if (isObjectId(value)) {
      ids.push(value);
      continue;
    }

    const name = String(value).trim();
    if (!name) continue;
    const slug = toSlug(name);
    const tag = await Tag.findOneAndUpdate(
      { $or: [{ slug }, { name }] },
      { name, slug },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log("Resolved tag:", name, "to ID:", tag._id);
    ids.push(tag._id);
  }

  return ids;
};

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const resolveReportBody = (payload = {}, fallback = "") => {
  const directBody = [payload.body, payload.richText, payload.content_html, payload.content, fallback]
    .find((value) => String(value || "").trim());
  if (directBody) return String(directBody).trim();

  const plainFallback = [payload.summary, payload.subtitle, payload.title]
    .find((value) => String(value || "").trim());
  return plainFallback ? `<p>${escapeHtml(plainFallback)}</p>` : "";
};

const resolveEditableStatus = (requestedStatus, currentStatus, role) => {
  const current = normalizeWorkflowStatus(currentStatus || "draft");
  const requested = requestedStatus ? normalizeWorkflowStatus(requestedStatus) : current;
  if (!requested) return current;
  if (!canTransitionStatus({ currentStatus: current, nextStatus: requested, role })) return current;
  return requested;
};

exports.create = async (req, res) => {
  try {
    if (!req.userInfo) return res.status(401).json({ message: "Unauthorized" });
    if (!["author", "admin"].includes(req.userInfo.role)) {
      return res.status(403).json({ message: "Not allowed to create report" });
    }

    const title = req.body.title || "";
    const body = resolveReportBody(req.body);

    if (!body) {
      return res.status(400).json({ message: "Report body is required. Add body content or a summary before saving." });
    }

    console.log("DEBUG: Raw tags input:", req.body.tags, "Type:", typeof req.body.tags);
    const tagIds = await resolveTagIds(req.body.tags);

    const requestedStatus = req.body.status ? normalizeWorkflowStatus(req.body.status) : "";
    const initialStatus = resolveEditableStatus(req.body.status, "draft", req.userInfo.role);
    if (requestedStatus && requestedStatus !== initialStatus) {
      await logOperationalEvent({
        type: "workflow_failure",
        severity: "warning",
        contentType: "report",
        message: "Blocked invalid report create status.",
        actor: req.userInfo,
        metadata: { requestedStatus, allowedStatus: initialStatus },
      });
      return res.status(403).json({ message: `Cannot create report with status ${requestedStatus}` });
    }
    if (initialStatus === "scheduled" && !req.body.publishDate) {
      return res.status(400).json({ message: "publishDate is required when scheduling a report" });
    }

    const uniqueSlug = await buildUniqueSlug(Report, req.body.slug || title);
    if (req.body.slug && uniqueSlug !== toSlug(req.body.slug)) {
      await logOperationalEvent({
        type: "slug_collision",
        severity: "warning",
        contentType: "report",
        message: "Report slug auto-renamed during create.",
        actor: req.userInfo,
        metadata: { requestedSlug: req.body.slug, assignedSlug: uniqueSlug },
      });
    }

    const report = await Report.create({
      title,
      subtitle: req.body.subtitle || "",
      summary: req.body.summary || "",
      body,
      richText: req.body.richText || body,
      blocks: req.body.blocks || [],
      slug: uniqueSlug,
      readingTime: readingTime(body),
      author: req.userInfo._id,
      heroImage: req.body.heroImage || {},
      inlineImages: req.body.inlineImages || [],
      multiImages: req.body.multiImages || [],
      videoUrl: req.body.videoUrl || "",
      audioUrl: req.body.audioUrl || "",
      location: req.body.location || "",
      category: req.body.category || null,
      subCategory: req.body.subCategory || null,
      tags: tagIds,
      hashtags: req.body.hashtags || [],
      topics: req.body.topics || [],
      relatedStories: req.body.relatedStories || [],
      liveUpdates: req.body.liveUpdates || [],
      comments: req.body.comments || [],
      suggestions: req.body.suggestions || [],
      seo: req.body.seo || {},
      ...normalizeContentSeoPayload(req.body, { body }),
      status: initialStatus,
      isBreaking: !!req.body.isBreaking,
      isHero: !!req.body.isHero,
      isTopStory: !!req.body.isTopStory,
      isLive: !!req.body.isLive,
      publishDate: req.body.publishDate || null,
    });

    await createContentVersion({
      contentType: "report",
      contentId: report._id,
      action: "create",
      actor: {
        id: req.userInfo._id,
        name: req.userInfo.name,
        role: req.userInfo.role,
      },
      note: req.body.versionNote || "Initial report draft created",
      source: req.body.saveSource || "manual",
      beforeSnapshot: null,
      afterSnapshot: pickVersionSnapshot(report.toObject()),
    });

    res.status(201).json(report);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

exports.getAllReports = async (req, res) => {
  try {
    const filter = {};

    if (req.query.status) filter.status = req.query.status;
    if (req.userInfo.role === "author") filter.author = req.userInfo._id;

    const reports = await Report.find(filter)
      .populate("category subCategory tags author")
      .sort({ createdAt: -1 });

    res.json(reports);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch reports" });
  }
};

exports.getStats = async (req, res) => {
  try {
    const baseFilter = req.userInfo?.role === "author" ? { author: req.userInfo._id } : {};

    const [totals, trending, topStories, totalArticles, distinctTags, topCategoryAgg] = await Promise.all([
      Report.aggregate([
        { $match: baseFilter },
        { $group: { _id: null, totalViews: { $sum: "$views" } } },
      ]),
      Report.find({ ...baseFilter, status: "published" })
        .select("title views")
        .sort({ views: -1, publishedAt: -1 })
        .limit(5),
      Report.find({ ...baseFilter, status: "published", isTopStory: true })
        .select("title")
        .sort({ publishedAt: -1 })
        .limit(5),
      Report.countDocuments(baseFilter),
      Report.distinct("tags", baseFilter),
      Report.aggregate([
        {
          $match: {
            ...baseFilter,
            category: { $ne: null },
          },
        },
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 1 },
        {
          $lookup: {
            from: "categories",
            localField: "_id",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            name: "$category.name",
            count: 1,
          },
        },
      ]),
    ]);

    res.json({
      views: totals?.[0]?.totalViews || 0,
      totalArticles: totalArticles || 0,
      activeTags: distinctTags?.length || 0,
      topCategory: topCategoryAgg?.[0]?.name || "N/A",
      trending,
      topStories,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load report stats" });
  }
};

exports.getApproved = async (req, res) => {
  try {
    const reports = await Report.find({ status: "published" })
      .populate("category subCategory tags")
      .sort({ publishedAt: -1 });
    res.json(reports);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch approved reports" });
  }
};

exports.previewSingle = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id).populate("category subCategory tags");
    if (!report) return res.status(404).json({ message: "Report not found" });
    res.json({ report });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch report preview" });
  }
};

exports.update = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: "Report not found" });

    if (req.userInfo.role !== "admin" && report.author.toString() !== req.userInfo._id.toString()) {
      return res.status(403).json({ message: "You can only update your own reports" });
    }

    const beforeSnapshot = pickVersionSnapshot(report.toObject());

    report.title = req.body.title ?? report.title;
    report.subtitle = req.body.subtitle ?? report.subtitle;
    report.summary = req.body.summary ?? report.summary;
    const body = resolveReportBody(req.body, report.body);
    if (!body) {
      return res.status(400).json({ message: "Report body is required. Add body content or a summary before saving." });
    }

    report.body = body;
    report.richText = req.body.richText ?? report.richText ?? body;
    report.blocks = req.body.blocks ?? report.blocks;
    applyContentSeoPayload(report, req.body);
    const requestedStatus = req.body.status ? normalizeWorkflowStatus(req.body.status) : "";
    const nextStatus = resolveEditableStatus(req.body.status, report.status, req.userInfo.role);
    if (requestedStatus && requestedStatus !== nextStatus) {
      await logOperationalEvent({
        type: "workflow_failure",
        severity: "warning",
        contentType: "report",
        contentId: report._id,
        message: "Blocked invalid report workflow transition.",
        actor: req.userInfo,
        metadata: { from: report.status, requestedStatus, allowedStatus: nextStatus },
      });
      return res.status(403).json({ message: `Cannot move report from ${report.status} to ${requestedStatus}` });
    }

    if (req.body.slug !== undefined || !report.slug) {
      report.slug = await buildUniqueSlug(Report, req.body.slug || report.title, report._id);
      if (req.body.slug && report.slug !== toSlug(req.body.slug)) {
        await logOperationalEvent({
          type: "slug_collision",
          severity: "warning",
          contentType: "report",
          contentId: report._id,
          message: "Report slug auto-renamed during update.",
          actor: req.userInfo,
          metadata: { requestedSlug: req.body.slug, assignedSlug: report.slug },
        });
      }
    }
    report.readingTime = readingTime(report.body);

    report.heroImage = req.body.heroImage ?? report.heroImage;
    report.inlineImages = req.body.inlineImages ?? report.inlineImages;
    report.multiImages = req.body.multiImages ?? report.multiImages;
    report.videoUrl = req.body.videoUrl ?? report.videoUrl;
    report.audioUrl = req.body.audioUrl ?? report.audioUrl;
    report.location = req.body.location ?? report.location;

    report.category = req.body.category ?? report.category;
    report.subCategory = req.body.subCategory ?? report.subCategory;

    if (req.body.tags !== undefined) {
      report.tags = await resolveTagIds(req.body.tags);
    }
    report.hashtags = req.body.hashtags ?? report.hashtags;
    report.topics = req.body.topics ?? report.topics;
    report.relatedStories = req.body.relatedStories ?? report.relatedStories;
    report.liveUpdates = req.body.liveUpdates ?? report.liveUpdates;
    report.comments = req.body.comments ?? report.comments;
    report.suggestions = req.body.suggestions ?? report.suggestions;
    report.seo = req.body.seo ?? report.seo;

    report.status = nextStatus;
    if (report.status === "scheduled" && !req.body.publishDate && !report.publishDate) {
      return res.status(400).json({ message: "publishDate is required when scheduling a report" });
    }
    report.isBreaking = req.body.isBreaking ?? report.isBreaking;
    report.isHero = req.body.isHero ?? report.isHero;
    report.isTopStory = req.body.isTopStory ?? report.isTopStory;
    report.isLive = req.body.isLive ?? report.isLive;
    report.publishDate = req.body.publishDate ?? report.publishDate;

    await report.save();

    await createContentVersion({
      contentType: "report",
      contentId: report._id,
      action: "update",
      actor: {
        id: req.userInfo._id,
        name: req.userInfo.name,
        role: req.userInfo.role,
      },
      note: req.body.versionNote || "Report content updated",
      source: req.body.saveSource || "manual",
      beforeSnapshot,
      afterSnapshot: pickVersionSnapshot(report.toObject()),
    });

    res.json(report);
  } catch (err) {
    console.error(err);
    await logOperationalEvent({
      type: "save_failure",
      severity: "error",
      contentType: "report",
      contentId: req.params.id,
      message: "Report update failed.",
      actor: req.userInfo,
      metadata: { error: err.message },
    });
    res.status(500).json({ message: "Error updating report" });
  }
};

exports.approve = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: "Report not found" });

    if (req.userInfo.role !== "admin") {
      return res.status(403).json({ message: "Only admins can approve reports" });
    }

    const beforeSnapshot = pickVersionSnapshot(report.toObject());
    if (!canTransitionStatus({ currentStatus: report.status, nextStatus: "approved", role: req.userInfo.role })) {
      return res.status(400).json({ message: `Cannot approve report from status ${report.status}` });
    }
    report.status = "approved";
    await report.save();
    await logOperationalEvent({
      type: "workflow",
      severity: "info",
      contentType: "report",
      contentId: report._id,
      message: "Report approved.",
      actor: req.userInfo,
      metadata: { status: "approved" },
    });

    await createContentVersion({
      contentType: "report",
      contentId: report._id,
      action: "status-change",
      actor: {
        id: req.userInfo._id,
        name: req.userInfo.name,
        role: req.userInfo.role,
      },
      note: "Report approved",
      source: "workflow",
      beforeSnapshot,
      afterSnapshot: pickVersionSnapshot(report.toObject()),
    });

    const fullReport = await Report.findById(report._id).populate("category subCategory tags");
    res.json(fullReport);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error approving report" });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const allowed = ["draft", "approved", "published", "drop", "editing"];
    const status = normalizeWorkflowStatus(req.body.status);
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: "Report not found" });

    const beforeSnapshot = pickVersionSnapshot(report.toObject());
    if (!canTransitionStatus({ currentStatus: report.status, nextStatus: status, role: req.userInfo.role })) {
      await logOperationalEvent({
        type: "workflow_failure",
        severity: "warning",
        contentType: "report",
        contentId: report._id,
        message: "Blocked invalid report status update.",
        actor: req.userInfo,
        metadata: { from: report.status, requestedStatus: status },
      });
      return res.status(400).json({ message: `Cannot move report from ${report.status} to ${status}` });
    }

    report.status = status;
    if (status === "published") {
      report.publishedAt = new Date();
      report.published_at = report.publishedAt;
    }

    await report.save();
    if (status === "published") {
      await logOperationalEvent({
        type: "publish",
        severity: "info",
        contentType: "report",
        contentId: report._id,
        message: `Report published.`,
        actor: req.userInfo,
        metadata: { status, publishDate: report.publishDate },
      });
    }
    await createContentVersion({
      contentType: "report",
      contentId: report._id,
      action: "status-change",
      actor: {
        id: req.userInfo._id,
        name: req.userInfo.name,
        role: req.userInfo.role,
      },
      note: req.body.versionNote || `Report status changed to ${status}`,
      source: "workflow",
      beforeSnapshot,
      afterSnapshot: pickVersionSnapshot(report.toObject()),
    });
    const fullReport = await Report.findById(report._id).populate("category subCategory tags author");
    res.json(fullReport);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update report status" });
  }
};

exports.single = async (req, res) => {
  try {
    const report = await Report.findOne({
      slug: req.params.slug,
      status: "published",
    }).populate("category subCategory tags");

    if (!report) return res.status(404).json({ message: "Report not found" });

    report.views = (report.views || 0) + 1;
    await report.save();

    res.json(report);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching report" });
  }
};

exports.addLive = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: "Report not found" });

    if (req.userInfo.role !== "admin" && report.author.toString() !== req.userInfo._id.toString()) {
      return res.status(403).json({ message: "You can only add live updates to your own reports" });
    }

    report.isLive = true;
    report.liveUpdates.unshift(req.body);
    await report.save();
    res.json(report);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error adding live update" });
  }
};

exports.remove = async (req, res) => {
  await Report.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
};

exports.getVersionHistory = async (req, res) => {
  try {
    const versions = await ContentVersion.find({
      contentType: "report",
      contentId: req.params.id,
    })
      .sort({ version: -1 })
      .limit(80);

    res.json(versions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to load report version history" });
  }
};

exports.rollbackToVersion = async (req, res) => {
  try {
    const version = await ContentVersion.findOne({
      _id: req.params.versionId,
      contentType: "report",
      contentId: req.params.id,
    });
    if (!version) return res.status(404).json({ message: "Version not found" });

    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: "Report not found" });

    if (req.userInfo.role !== "admin" && report.author.toString() !== req.userInfo._id.toString()) {
      return res.status(403).json({ message: "You can only rollback your own reports" });
    }

    const beforeSnapshot = pickVersionSnapshot(report.toObject());
    Object.assign(report, version.snapshot || {});
    report.slug = toSlug(report.slug || report.title);
    report.readingTime = readingTime(report.body);
    await report.save();
    await logOperationalEvent({
      type: "rollback",
      severity: "warning",
      contentType: "report",
      contentId: report._id,
      message: `Report rolled back to version ${version.version}.`,
      actor: req.userInfo,
      metadata: { versionId: version._id, version: version.version },
    });

    await createContentVersion({
      contentType: "report",
      contentId: report._id,
      action: "rollback",
      actor: {
        id: req.userInfo._id,
        name: req.userInfo.name,
        role: req.userInfo.role,
      },
      note: req.body.versionNote || `Rolled back report to version ${version.version}`,
      source: "rollback",
      beforeSnapshot,
      afterSnapshot: pickVersionSnapshot(report.toObject()),
    });

    res.json(report);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to rollback report version" });
  }
};
