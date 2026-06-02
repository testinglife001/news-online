const slugify = require("slugify");
const AiPresenterProfile = require("../models/AiPresenterProfile");
const AiNewsStudioProject = require("../models/AiNewsStudioProject");
const {
  defaultPresenterPayload,
  ensureDefaultInfluencerPresenter,
  ensureDefaultPresenter,
  generateStudioProject,
  queueRender,
} = require("../services/aiNewsStudio.service");
const { queueRenderJob } = require("../services/aiRenderWorker.service");
const { providerStatus: ttsProviderStatus } = require("../services/aiTtsProvider.service");
const { providerPreflight } = require("../services/aiProviderAdapters.service");

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

const status = asyncHandler(async (req, res) => {
  const [presenters, projects, queued, generated] = await Promise.all([
    AiPresenterProfile.countDocuments(),
    AiNewsStudioProject.countDocuments(),
    AiNewsStudioProject.countDocuments({ status: "render_queued" }),
    AiNewsStudioProject.countDocuments({ status: "generated" }),
  ]);
  res.json({
    success: true,
    data: {
      providers: {
        text: process.env.AI_NEWS_STUDIO_TEXT_PROVIDER || "local-template",
        image: process.env.AI_NEWS_STUDIO_IMAGE_PROVIDER || "local-prompt",
        voice: ttsProviderStatus(),
        render: process.env.AI_NEWS_STUDIO_RENDER_PROVIDER || "ffmpeg-or-remotion-worker",
      },
      totals: { presenters, projects, queued, generated },
    },
  });
});

const providers = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: providerPreflight({
      text: req.query.text,
      image: req.query.image,
      voice: req.query.voice,
      avatar: req.query.avatar,
      assembly: req.query.assembly,
    }),
  });
});

const listPresenters = asyncHandler(async (req, res) => {
  const presenters = await AiPresenterProfile.find().sort({ updatedAt: -1 }).limit(100);
  res.json({ success: true, data: presenters });
});

const createPresenter = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "AI News Presenter").trim();
  const payload = {
    ...defaultPresenterPayload(name),
    ...req.body,
    name,
    slug: req.body.slug || slugify(name, { lower: true, strict: true }),
    createdBy: req.userInfo?._id,
  };
  const presenter = await AiPresenterProfile.create(payload);
  res.status(201).json({ success: true, data: presenter });
});

const seedDefaultPresenter = asyncHandler(async (req, res) => {
  const presenter = await ensureDefaultPresenter(req.userInfo?._id);
  res.status(201).json({ success: true, data: presenter });
});

const seedInfluencerPresenter = asyncHandler(async (req, res) => {
  const presenter = await ensureDefaultInfluencerPresenter(req.userInfo?._id);
  res.status(201).json({ success: true, data: presenter });
});

const listProjects = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.format) filter.format = req.query.format;
  const projects = await AiNewsStudioProject.find(filter)
    .populate("presenter")
    .sort({ updatedAt: -1 })
    .limit(Math.min(100, Number(req.query.limit) || 50));
  res.json({ success: true, data: projects });
});

const generateProject = asyncHandler(async (req, res) => {
  const project = await generateStudioProject({
    contentId: req.body.contentId,
    contentModel: req.body.contentModel || "Content",
    presenterId: req.body.presenterId,
    format: req.body.format || "short",
    presenterMode: req.body.presenterMode || "faceless",
    userId: req.userInfo?._id,
  });
  res.status(201).json({ success: true, data: project });
});

const updateProject = asyncHandler(async (req, res) => {
  const allowed = ["headline", "summary", "hook", "caption", "hashtags", "voiceoverScript", "imagePrompt", "thumbnailPrompt", "scenes", "review", "output", "status"];
  const update = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }
  const project = await AiNewsStudioProject.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true }).populate("presenter");
  if (!project) return res.status(404).json({ success: false, message: "AI news studio project not found" });
  return res.json({ success: true, data: project });
});

const queueProjectRender = asyncHandler(async (req, res) => {
  const project = await queueRender(req.params.id, req.userInfo?._id);
  const job = await queueRenderJob(project._id, {
    engine: req.body.engine || "ffmpeg",
    runAt: req.body.runAt,
    userId: req.userInfo?._id,
  });
  res.status(201).json({ success: true, data: { project, job } });
});

module.exports = {
  createPresenter,
  generateProject,
  listPresenters,
  listProjects,
  queueProjectRender,
  providers,
  seedInfluencerPresenter,
  seedDefaultPresenter,
  status,
  updateProject,
};
