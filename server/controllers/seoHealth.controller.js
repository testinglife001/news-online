const {
  getSeoAuditHistory,
  getSeoHealthStatus,
  runLiveSeoAudit,
} = require("../services/seoMonitoring.service");

function health(req, res) {
  return res.json({
    success: true,
    data: getSeoHealthStatus(),
  });
}

function history(req, res) {
  const limit = Number(req.query.limit || 20);
  return res.json({
    success: true,
    data: getSeoAuditHistory(limit),
  });
}

async function run(req, res, next) {
  try {
    const audit = await runLiveSeoAudit({
      baseUrl: req.body?.baseUrl || req.query.baseUrl,
      paths: Array.isArray(req.body?.paths) ? req.body.paths : undefined,
      timeoutMs: req.body?.timeoutMs || req.query.timeoutMs,
    });

    return res.status(audit.ok ? 200 : 500).json({
      success: audit.ok,
      data: audit,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  health,
  history,
  run,
};
