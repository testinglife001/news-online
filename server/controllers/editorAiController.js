const { runEditorAiTask } = require("../services/editorAiService");
const EditorAiAudit = require("../models/EditorAiAudit");
const EditorAiUsageDaily = require("../models/EditorAiUsageDaily");
const { logOperationalEvent } = require("../utils/operationalEvents");

const aiRateStore = new Map();
const RATE_WINDOW_MS = Number(process.env.AI_RATE_WINDOW_MS || 60_000);
const RATE_LIMIT = Number(process.env.AI_RATE_LIMIT || 20);
const DAILY_LIMITS = {
  admin: Number(process.env.AI_DAILY_LIMIT_ADMIN || 1200),
  author: Number(process.env.AI_DAILY_LIMIT_AUTHOR || 500),
  user: Number(process.env.AI_DAILY_LIMIT_USER || 200),
};

const checkRateLimit = (userId) => {
  const now = Date.now();
  const key = String(userId || "anonymous");
  const bucket = aiRateStore.get(key) || [];
  const next = bucket.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (next.length >= RATE_LIMIT) return false;
  next.push(now);
  aiRateStore.set(key, next);
  return true;
};

const validateText = (value, field) => {
  const text = String(value || "").trim();
  if (!text) {
    const error = new Error(`${field} is required`);
    error.statusCode = 400;
    throw error;
  }
  return text;
};

const runTask = (task) => async (req, res, next) => {
  try {
    const userId = req.userInfo?._id;
    const role = req.userInfo?.role || "user";
    if (!checkRateLimit(userId)) {
      return res.status(429).json({ message: "Too many AI requests. Please wait a moment and retry." });
    }
    const day = new Date().toISOString().slice(0, 10);
    const dailyLimit = DAILY_LIMITS[role] ?? DAILY_LIMITS.user;
    const usage = await EditorAiUsageDaily.findOne({ userId, day });
    if ((usage?.count || 0) >= dailyLimit) {
      return res.status(429).json({ message: `Daily AI quota reached (${dailyLimit}).` });
    }

    const payload = req.body || {};
    if (task === "generate") payload.prompt = validateText(payload.prompt, "prompt");
    if (task === "summarize") payload.text = validateText(payload.text, "text");
    if (task === "rewrite") payload.text = validateText(payload.text, "text");
    if (task === "grammar") payload.text = validateText(payload.text, "text");
    if (task === "seo") payload.title = validateText(payload.title, "title");

    const data = await runEditorAiTask({ task, payload });
    if (data.source === "fallback") {
      await logOperationalEvent({
        type: "ai_fallback",
        severity: "warning",
        contentType: req.body?.contentType || "generic",
        contentId: req.body?.contentId || "",
        message: `AI ${task} used fallback provider.`,
        actor: req.userInfo,
        metadata: { task, applyMode: req.body?.applyMode || "preview", blockId: req.body?.blockId || "" },
      });
    }
    await EditorAiUsageDaily.updateOne(
      { userId, day },
      { $inc: { count: 1 } },
      { upsert: true }
    );
    await EditorAiAudit.create({
      user: {
        id: req.userInfo?._id,
        name: req.userInfo?.name,
        role: req.userInfo?.role,
      },
      contentType: req.body?.contentType || "generic",
      contentId: req.body?.contentId || "",
      blockId: req.body?.blockId || "",
      task,
      source: data.source,
      applyMode: req.body?.applyMode || "preview",
      promptMeta: {
        tone: payload?.tone || "",
        textLength: String(payload?.text || "").length,
        promptLength: String(payload?.prompt || "").length,
        titleLength: String(payload?.title || "").length,
      },
      resultMeta: {
        outputLength: JSON.stringify(data.result || {}).length,
        fields: Object.keys(data.result || {}),
      },
    });
    res.json({
      ok: true,
      task,
      source: data.source,
      result: data.result,
      quota: {
        day,
        used: (usage?.count || 0) + 1,
        limit: dailyLimit,
      },
    });
  } catch (error) {
    next(error);
  }
};

const history = async (req, res, next) => {
  try {
    const query = {};
    if (req.query.contentType) query.contentType = req.query.contentType;
    if (req.query.contentId) query.contentId = String(req.query.contentId);
    if (req.query.blockId) query.blockId = String(req.query.blockId);
    const logs = await EditorAiAudit.find(query).sort({ createdAt: -1 }).limit(40);
    res.json(logs);
  } catch (error) {
    next(error);
  }
};

const stats = async (req, res, next) => {
  try {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [taskCounts, sourceCounts, recentErrorsLikeFallback, topUsers] = await Promise.all([
      EditorAiAudit.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: "$task", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      EditorAiAudit.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: "$source", count: { $sum: 1 } } },
      ]),
      EditorAiAudit.countDocuments({ createdAt: { $gte: since }, source: "fallback" }),
      EditorAiAudit.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: "$user.name", count: { $sum: 1 }, role: { $first: "$user.role" } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
    ]);

    res.json({
      window: "7d",
      taskCounts,
      sourceCounts,
      fallbackCount: recentErrorsLikeFallback,
      topUsers,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  generate: runTask("generate"),
  summarize: runTask("summarize"),
  rewrite: runTask("rewrite"),
  grammar: runTask("grammar"),
  seo: runTask("seo"),
  history,
  stats,
};
