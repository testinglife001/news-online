const OperationalEvent = require("../models/OperationalEvent");

const logOperationalEvent = async ({
  type,
  severity = "info",
  contentType = "",
  contentId = "",
  message = "",
  actor = null,
  metadata = {},
}) => {
  try {
    await OperationalEvent.create({
      type,
      severity,
      contentType,
      contentId: contentId ? String(contentId) : "",
      message,
      actor: actor
        ? {
            id: actor.id || actor._id || undefined,
            name: actor.name || actor.email || "",
            role: actor.role || "",
          }
        : undefined,
      metadata,
    });
  } catch (error) {
    console.warn("[ops] failed to write operational event:", error.message);
  }
};

module.exports = {
  logOperationalEvent,
};
