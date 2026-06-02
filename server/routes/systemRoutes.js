const router = require("express").Router();
const { auth, adminOnly } = require("../middlewares/authMiddleware");
const { runScheduledPublishNow, PUBLISH_CRON } = require("../utils/scheduler");
const OperationalEvent = require("../models/OperationalEvent");

router.post("/scheduler/run", auth, adminOnly, async (req, res) => {
  try {
    if (process.env.NODE_ENV === "production") {
      return res.status(403).json({ message: "Manual scheduler trigger is disabled in production" });
    }

    const result = await runScheduledPublishNow();
    res.json({
      ok: true,
      cron: PUBLISH_CRON,
      published: result,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to run scheduler publish check" });
  }
});

router.get("/events", auth, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 30, type, severity, days, search } = req.query;

    const filter = {};
    if (type) filter.type = { $in: type.split(",") };
    if (severity) filter.severity = severity;
    if (days) {
      filter.createdAt = { $gte: new Date(Date.now() - parseInt(days, 10) * 86400000) };
    }
    if (search) filter.message = { $regex: search, $options: "i" };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));
    const skip = (pageNum - 1) * limitNum;

    const [events, total] = await Promise.all([
      OperationalEvent.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      OperationalEvent.countDocuments(filter),
    ]);

    res.json({
      data: events,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to load events." });
  }
});

router.delete("/events/cleanup", auth, adminOnly, async (req, res) => {
  try {
    const { olderThanDays = 90 } = req.query;
    const cutoff = new Date(Date.now() - parseInt(olderThanDays, 10) * 86400000);
    const result = await OperationalEvent.deleteMany({ createdAt: { $lt: cutoff } });
    res.json({ message: `Cleaned up ${result.deletedCount} events older than ${olderThanDays} days.` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Cleanup failed." });
  }
});

router.get("/operations", auth, adminOnly, async (req, res) => {
  try {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [recent, byType, bySeverity] = await Promise.all([
      OperationalEvent.find({ createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(40),
      OperationalEvent.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: "$type", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      OperationalEvent.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: "$severity", count: { $sum: 1 } } },
      ]),
    ]);

    const countOf = (items, key) => items.find((item) => item._id === key)?.count || 0;
    res.json({
      window: "7d",
      counts: {
        schedulerFailures: countOf(byType, "scheduler_failure"),
        aiFallbacks: countOf(byType, "ai_fallback"),
        uploadFailures: countOf(byType, "upload_failure"),
        workflowEvents: countOf(byType, "workflow"),
        workflowFailures: countOf(byType, "workflow_failure"),
        slugCollisions: countOf(byType, "slug_collision"),
        publishes: countOf(byType, "publish"),
        rollbacks: countOf(byType, "rollback"),
        warnings: countOf(bySeverity, "warning"),
        errors: countOf(bySeverity, "error"),
      },
      byType,
      bySeverity,
      recent,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to load operational events" });
  }
});

module.exports = router;
