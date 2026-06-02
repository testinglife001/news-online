const CMSAuditLog = require("../models/CMSAuditLog");

exports.logCMSAction = async ({
  configType,
  configId,
  action,
  actor = null,
  before = null,
  after = null,
}) => {
  try {
    await CMSAuditLog.create({
      configType,
      configId,
      action,
      actor,
      before,
      after,
    });
  } catch (err) {
    console.error("CMS audit log failed", err);
  }
};

exports.getAuditLogs = async (req, res) => {
  try {
    const filter = {};
    if (req.query.type) filter.configType = req.query.type;

    const logs = await CMSAuditLog.find(filter)
      .populate("actor", "name email role")
      .sort({ createdAt: -1 })
      .limit(Number(req.query.limit || 50));

    res.json(logs);
  } catch (err) {
    console.error("getAuditLogs failed", err);
    res.status(500).json({ message: "Failed to load CMS audit logs" });
  }
};

exports.getAuditLogsByConfig = async (req, res) => {
  try {
    const logs = await CMSAuditLog.find({ configId: req.params.configId })
      .populate("actor", "name email role")
      .sort({ createdAt: -1 });

    res.json(logs);
  } catch (err) {
    console.error("getAuditLogsByConfig failed", err);
    res.status(500).json({ message: "Failed to load config audit logs" });
  }
};
