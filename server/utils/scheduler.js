const cron = require("node-cron");
const Report = require("../models/Report");
const News = require("../models/News");
const { pickVersionSnapshot, createContentVersion } = require("./versioning");
const { logOperationalEvent } = require("./operationalEvents");

const PUBLISH_CRON = process.env.PUBLISH_CRON || "0 * * * *"; // every 1 hour

const runScheduledPublishNow = async () => {
  try {
    const now = new Date();

    const scheduledReports = await Report.find({
      status: "scheduled",
      publishDate: { $lte: now },
    });
    let reportPublished = 0;
    for (const report of scheduledReports) {
      const beforeSnapshot = pickVersionSnapshot(report.toObject());
      report.status = "published";
      report.publishedAt = now;
      await report.save();
      await createContentVersion({
        contentType: "report",
        contentId: report._id,
        action: "status-change",
        actor: { name: "Scheduled Worker", role: "system" },
        note: `Scheduled report published by cron at ${now.toISOString()}`,
        source: "system",
        beforeSnapshot,
        afterSnapshot: pickVersionSnapshot(report.toObject()),
      });
      await logOperationalEvent({
        type: "publish",
        severity: "info",
        contentType: "report",
        contentId: report._id,
        message: "Scheduled report published by worker.",
        actor: { name: "Scheduled Worker", role: "system" },
        metadata: { publishDate: report.publishDate, cron: PUBLISH_CRON },
      });
      reportPublished += 1;
    }

    const scheduledNews = await News.find({
      status: "scheduled",
      publishDate: { $lte: now },
    });
    let newsPublished = 0;
    for (const article of scheduledNews) {
      const beforeSnapshot = pickVersionSnapshot(article.toObject());
      article.status = "published";
      article.publishedAt = now;
      await article.save();
      await createContentVersion({
        contentType: "news",
        contentId: article._id,
        action: "status-change",
        actor: { name: "Scheduled Worker", role: "system" },
        note: `Scheduled news published by cron at ${now.toISOString()}`,
        source: "system",
        beforeSnapshot,
        afterSnapshot: pickVersionSnapshot(article.toObject()),
      });
      await logOperationalEvent({
        type: "publish",
        severity: "info",
        contentType: "news",
        contentId: article._id,
        message: "Scheduled news published by worker.",
        actor: { name: "Scheduled Worker", role: "system" },
        metadata: { publishDate: article.publishDate, cron: PUBLISH_CRON },
      });
      newsPublished += 1;
    }

    return { reports: reportPublished, news: newsPublished };
  } catch (error) {
    console.error("Scheduled publishing check failed:", error.message);
    await logOperationalEvent({
      type: "scheduler_failure",
      severity: "error",
      message: "Scheduled publishing check failed.",
      actor: { name: "Scheduled Worker", role: "system" },
      metadata: { error: error.message, cron: PUBLISH_CRON },
    });
    throw error;
  }
};

cron.schedule(PUBLISH_CRON, async () => {
  try {
    const result = await runScheduledPublishNow();
    console.log(
      `Scheduled publishing check complete (cron: ${PUBLISH_CRON}, reports: ${result.reports}, news: ${result.news})`
    );
  } catch (error) {
    console.error("Scheduled publishing check failed:", error.message);
  }
});

module.exports = { runScheduledPublishNow, PUBLISH_CRON };
