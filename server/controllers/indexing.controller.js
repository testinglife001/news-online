const { submitAllSearchEngines } = require("../services/indexing.service");
const { buildIndexNowPayload } = require("../services/indexNow.service");

async function submitIndexing(req, res, next) {
  try {
    const urls = req.body.urls || req.body.url;
    if (!urls || (Array.isArray(urls) && urls.length === 0)) {
      return res.status(400).json({ message: "At least one URL is required." });
    }

    const result = await submitAllSearchEngines(urls);
    return res.json(result);
  } catch (error) {
    return next(error);
  }
}

function indexNowStatus(req, res) {
  const sampleUrl = req.query.url || process.env.SITE_URL || process.env.BASE_URL || "";
  const payload = buildIndexNowPayload(sampleUrl ? [sampleUrl] : []);
  return res.json({
    configured: Boolean(payload.host && payload.key),
    host: payload.host,
    keyLocation: payload.keyLocation,
    hasKey: Boolean(payload.key),
  });
}

module.exports = { indexNowStatus, submitIndexing };
