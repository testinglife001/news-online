const News = require("../models/News");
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

const PUBLIC_STATUSES = ["published"];
const EDITABLE_STATUSES = ["draft", "approved", "published", "drop", "editing"];

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const resolveNewsBody = (payload = {}, fallback = "") => {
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

exports.getPublic = async (req, res) => {
  try {
    const news = await News.find({ status: { $in: PUBLIC_STATUSES } })
      .populate("category subCategory")
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(Number(req.query.limit) || 60);
    res.json(news);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch public news" });
  }
};

exports.getPublicBySlug = async (req, res) => {
  try {
    const news = await News.findOne({
      slug: req.params.slug,
      status: { $in: PUBLIC_STATUSES },
    }).populate("category subCategory");

    if (!news) return res.status(404).json({ message: "News not found" });

    news.views = (news.views || 0) + 1;
    await news.save();
    res.json(news);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch public news article" });
  }
};

exports.getPreviewAll = async (req, res) => {
  try {
    const filter = {};
    if (req.userInfo?.role === "author") filter["author.name"] = req.userInfo.name;

    const news = await News.find(filter)
      .populate("category subCategory")
      .sort({ createdAt: -1 });
    res.json({ news });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch news" });
  }
};

exports.getById = async (req, res) => {
  try {
    const news = await News.findById(req.params.id).populate("category subCategory");
    if (!news) return res.status(404).json({ message: "News not found" });
    res.json({ news });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch news" });
  }
};

exports.getVersionHistory = async (req, res) => {
  try {
    const versions = await ContentVersion.find({
      contentType: "news",
      contentId: req.params.id,
    })
      .sort({ version: -1 })
      .limit(80);
    res.json(versions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to load news version history" });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const status = normalizeWorkflowStatus(req.body.status);
    if (!EDITABLE_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const news = await News.findById(req.params.id);
    if (!news) return res.status(404).json({ message: "News not found" });
    if (!canTransitionStatus({ currentStatus: news.status, nextStatus: status, role: req.userInfo.role })) {
      await logOperationalEvent({
        type: "workflow_failure",
        severity: "warning",
        contentType: "news",
        contentId: news._id,
        message: "Blocked invalid news status update.",
        actor: req.userInfo,
        metadata: { from: news.status, requestedStatus: status },
      });
      return res.status(400).json({ message: `Cannot move news from ${news.status} to ${status}` });
    }
    const beforeSnapshot = pickVersionSnapshot(news.toObject());
    news.status = status;
    if (status === "published") {
      news.publishedAt = new Date();
      news.published_at = news.publishedAt;
    }
    news.updatedAt = new Date();

    await news.save();
    if (status === "published") {
      await logOperationalEvent({
        type: status === "scheduled" ? "schedule" : "publish",
        severity: "info",
        contentType: "news",
        contentId: news._id,
        message: `News moved to ${status}.`,
        actor: req.userInfo,
        metadata: { status, publishDate: news.publishDate },
      });
    }
    await createContentVersion({
      contentType: "news",
      contentId: news._id,
      action: "status-change",
      actor: { id: req.userInfo._id, name: req.userInfo.name, role: req.userInfo.role },
      note: req.body.versionNote || `News status changed to ${status}`,
      source: "workflow",
      beforeSnapshot,
      afterSnapshot: pickVersionSnapshot(news.toObject()),
    });
    const fullNews = await News.findById(news._id).populate("category subCategory");
    res.json(fullNews);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update news status" });
  }
};

exports.remove = async (req, res) => {
  try {
    await News.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete news" });
  }
};

exports.create = async (req, res) => {
  try {
    const requestedStatus = req.body.status ? normalizeWorkflowStatus(req.body.status) : "";
    const initialStatus = resolveEditableStatus(req.body.status, "draft", req.userInfo.role);
    if (requestedStatus && requestedStatus !== initialStatus) {
      await logOperationalEvent({
        type: "workflow_failure",
        severity: "warning",
        contentType: "news",
        message: "Blocked invalid news create status.",
        actor: req.userInfo,
        metadata: { requestedStatus, allowedStatus: initialStatus },
      });
      return res.status(403).json({ message: `Cannot create news with status ${requestedStatus}` });
    }
    if (initialStatus === "scheduled" && !req.body.publishDate) {
      return res.status(400).json({ message: "publishDate is required when scheduling news" });
    }

    const body = resolveNewsBody(req.body);

    if (!body) {
      return res.status(400).json({ message: "News body is required. Add body content or a summary before saving." });
    }

    const payload = {
      ...req.body,
      ...normalizeContentSeoPayload(req.body),
      body,
      richText: req.body.richText || body,
      slug: await buildUniqueSlug(News, req.body.slug || req.body.title),
      readingTime: readingTime(body),
      status: initialStatus,
      author: req.body.author || {
        name: req.userInfo.name || req.userInfo.email || "Author",
        role: req.userInfo.role,
      },
    };

    if (req.body.slug && payload.slug !== toSlug(req.body.slug)) {
      await logOperationalEvent({
        type: "slug_collision",
        severity: "warning",
        contentType: "news",
        message: "News slug auto-renamed during create.",
        actor: req.userInfo,
        metadata: { requestedSlug: req.body.slug, assignedSlug: payload.slug },
      });
    }

    const news = await News.create(payload);
    await createContentVersion({
      contentType: "news",
      contentId: news._id,
      action: "create",
      actor: { id: req.userInfo._id, name: req.userInfo.name, role: req.userInfo.role },
      note: req.body.versionNote || "Initial news draft created",
      source: req.body.saveSource || "manual",
      beforeSnapshot: null,
      afterSnapshot: pickVersionSnapshot(news.toObject()),
    });
    res.status(201).json(news);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create news" });
  }
};

exports.update = async (req, res) => {
  try {
    const news = await News.findById(req.params.id);
    if (!news) return res.status(404).json({ message: "News not found" });

    const requestedStatus = req.body.status ? normalizeWorkflowStatus(req.body.status) : "";
    const nextStatus = resolveEditableStatus(req.body.status, news.status, req.userInfo.role);
    if (requestedStatus && requestedStatus !== nextStatus) {
      await logOperationalEvent({
        type: "workflow_failure",
        severity: "warning",
        contentType: "news",
        contentId: news._id,
        message: "Blocked invalid news workflow transition.",
        actor: req.userInfo,
        metadata: { from: news.status, requestedStatus, allowedStatus: nextStatus },
      });
      return res.status(403).json({ message: `Cannot move news from ${news.status} to ${requestedStatus}` });
    }

    const beforeSnapshot = pickVersionSnapshot(news.toObject());
    const uniqueSlug = await buildUniqueSlug(News, req.body.slug || req.body.title || news.title, news._id);
    if (req.body.slug && uniqueSlug !== toSlug(req.body.slug)) {
      await logOperationalEvent({
        type: "slug_collision",
        severity: "warning",
        contentType: "news",
        contentId: news._id,
        message: "News slug auto-renamed during update.",
        actor: req.userInfo,
        metadata: { requestedSlug: req.body.slug, assignedSlug: uniqueSlug },
      });
    }

    const body = resolveNewsBody(req.body, news.body);

    if (!body) {
      return res.status(400).json({ message: "News body is required. Add body content or a summary before saving." });
    }

    Object.entries(req.body).forEach(([field, value]) => {
      if (!["_id", "id", "createdAt", "updatedAt"].includes(field)) news[field] = value;
    });
    news.body = body;
    if (!news.richText) news.richText = body;
    applyContentSeoPayload(news, req.body);
    news.slug = uniqueSlug;
    news.readingTime = readingTime(body);
    news.updatedAt = new Date();
    news.status = nextStatus;

    if (news.status === "scheduled" && !req.body.publishDate && !news.publishDate) {
      return res.status(400).json({ message: "publishDate is required when scheduling news" });
    }

    await news.save();
    if (["scheduled", "published"].includes(news.status)) {
      await logOperationalEvent({
        type: news.status === "scheduled" ? "schedule" : "publish",
        severity: "info",
        contentType: "news",
        contentId: news._id,
        message: `News moved to ${news.status}.`,
        actor: req.userInfo,
        metadata: { status: news.status, publishDate: news.publishDate },
      });
    }
    await createContentVersion({
      contentType: "news",
      contentId: news._id,
      action: "update",
      actor: { id: req.userInfo._id, name: req.userInfo.name, role: req.userInfo.role },
      note: req.body.versionNote || "News content updated",
      source: req.body.saveSource || "manual",
      beforeSnapshot,
      afterSnapshot: pickVersionSnapshot(news.toObject()),
    });
    res.json(news);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update news" });
  }
};

exports.rollbackToVersion = async (req, res) => {
  try {
    const version = await ContentVersion.findOne({
      _id: req.params.versionId,
      contentType: "news",
      contentId: req.params.id,
    });
    if (!version) return res.status(404).json({ message: "Version not found" });

    const news = await News.findById(req.params.id);
    if (!news) return res.status(404).json({ message: "News not found" });

    const beforeSnapshot = pickVersionSnapshot(news.toObject());
    Object.assign(news, version.snapshot || {});
    news.slug = toSlug(news.slug || news.title);
    news.readingTime = readingTime(news.body || news.content_html || news.content);
    news.updatedAt = new Date();
    await news.save();
    await logOperationalEvent({
      type: "rollback",
      severity: "warning",
      contentType: "news",
      contentId: news._id,
      message: `News rolled back to version ${version.version}.`,
      actor: req.userInfo,
      metadata: { versionId: version._id, version: version.version },
    });

    await createContentVersion({
      contentType: "news",
      contentId: news._id,
      action: "rollback",
      actor: { id: req.userInfo._id, name: req.userInfo.name, role: req.userInfo.role },
      note: req.body.versionNote || `Rolled back news to version ${version.version}`,
      source: "rollback",
      beforeSnapshot,
      afterSnapshot: pickVersionSnapshot(news.toObject()),
    });

    res.json(news);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to rollback news version" });
  }
};
