const Source = require("../models/Source");
const IngestedStory = require("../models/IngestedStory");
const {
  generatePackageForStory,
  ingestActiveSources,
  ingestSource,
  updateStoryStatus,
} = require("../services/ingestion.service");

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

exports.status = asyncHandler(async (req, res) => {
  const [sources, activeSources, stories, needsReview, verified, duplicates] = await Promise.all([
    Source.countDocuments(),
    Source.countDocuments({ status: "active" }),
    IngestedStory.countDocuments(),
    IngestedStory.countDocuments({ ingestionStatus: { $in: ["imported", "needs_fact_check"] } }),
    IngestedStory.countDocuments({ ingestionStatus: "verified" }),
    IngestedStory.countDocuments({ ingestionStatus: "duplicate" }),
  ]);
  res.json({
    success: true,
    data: {
      sources,
      activeSources,
      stories,
      needsReview,
      verified,
      duplicates,
      providers: {
        defaultFetchTimeoutMs: Number(process.env.INGESTION_FETCH_TIMEOUT_MS) || 15000,
        maxItemsPerSource: Number(process.env.INGESTION_MAX_ITEMS_PER_SOURCE) || 30,
      },
    },
  });
});

exports.listSources = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.type) filter.type = req.query.type;
  const sources = await Source.find(filter).sort({ updatedAt: -1 }).limit(Math.min(Number(req.query.limit) || 100, 200));
  res.json({ success: true, data: sources });
});

exports.createSource = asyncHandler(async (req, res) => {
  const source = await Source.create({
    name: req.body.name,
    feedUrl: req.body.feedUrl || req.body.url,
    type: req.body.type || "rss",
    status: req.body.status || "active",
    category: req.body.category,
    language: req.body.language || "en",
    country: req.body.country,
    trustLevel: req.body.trustLevel || "unknown",
    editorialNotes: req.body.editorialNotes,
    defaultTags: req.body.defaultTags || req.body.tags || [],
  });
  res.status(201).json({ success: true, data: source });
});

exports.updateSource = asyncHandler(async (req, res) => {
  const allowed = ["name", "feedUrl", "type", "status", "category", "language", "country", "trustLevel", "editorialNotes", "defaultTags"];
  const update = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }
  if (req.body.url && !update.feedUrl) update.feedUrl = req.body.url;
  const source = await Source.findByIdAndUpdate(req.params.sourceId, update, { new: true, runValidators: true });
  if (!source) return res.status(404).json({ success: false, message: "Source not found" });
  res.json({ success: true, data: source });
});

exports.listStories = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.ingestionStatus = req.query.status;
  if (req.query.sourceId) filter.source = req.query.sourceId;
  if (req.query.category) filter.category = req.query.category;
  const stories = await IngestedStory.find(filter)
    .populate("source")
    .sort({ publishedAt: -1, updatedAt: -1 })
    .limit(Math.min(Number(req.query.limit) || 100, 200));
  res.json({ success: true, data: stories });
});

exports.runIngestion = asyncHandler(async (req, res) => {
  const { sourceId } = req.params;
  const result = await ingestSource(sourceId, {
    force: req.body.force,
    limit: req.body.limit,
    userId: req.userInfo?._id,
  });
  res.json({ success: true, message: "Ingestion successful", data: result });
});

exports.runAll = asyncHandler(async (req, res) => {
  const runs = await ingestActiveSources({
    limit: req.body.limit,
    limitSources: req.body.limitSources,
    userId: req.userInfo?._id,
  });
  res.json({ success: true, data: runs });
});

exports.updateStoryStatus = asyncHandler(async (req, res) => {
  const story = await updateStoryStatus(req.params.storyId, req.body.status, {
    notes: req.body.notes,
    userId: req.userInfo?._id,
  });
  res.json({ success: true, data: story });
});

exports.generateStoryPackage = asyncHandler(async (req, res) => {
  const story = await generatePackageForStory(req.params.storyId, {
    presenter: req.body.presenter,
    lang: req.body.lang,
    workflow: req.body.workflow,
    providers: req.body.providers,
    userId: req.userInfo?._id,
  });
  res.status(201).json({ success: true, data: story });
});
