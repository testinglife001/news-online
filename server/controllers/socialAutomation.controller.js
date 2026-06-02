const SocialAccount = require("../models/SocialAccount");
const SocialPost = require("../models/SocialPost");
const SocialPublishJob = require("../models/SocialPublishJob");
const GeneratedSocialAsset = require("../models/GeneratedSocialAsset");
const {
  buildSocialPublishPreview,
  createSocialDraft,
  providerStatus,
  runPublishJob,
  scheduleSocialPost,
} = require("../services/socialAutomation.service");
const { createDraftsFromRenderJob } = require("../services/socialVideoQueue.service");
const {
  buildPostPublishPreflight,
  globalPublishReadiness,
} = require("../services/socialCredentialPreflight.service");
const { runSocialUploadJob } = require("../services/socialUploadWorker.service");

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

const status = asyncHandler(async (req, res) => {
  const [accounts, drafts, scheduled, jobs] = await Promise.all([
    SocialAccount.countDocuments(),
    SocialPost.countDocuments({ status: "draft" }),
    SocialPost.countDocuments({ status: "scheduled" }),
    SocialPublishJob.countDocuments({ status: { $in: ["queued", "running"] } }),
  ]);
  res.json({
    success: true,
    data: {
      providers: providerStatus(),
      totals: { accounts, drafts, scheduled, jobs },
    },
  });
});

const listAccounts = asyncHandler(async (req, res) => {
  const accounts = await SocialAccount.find().sort({ updatedAt: -1 }).limit(100);
  res.json({ success: true, data: accounts });
});

const upsertAccount = asyncHandler(async (req, res) => {
  const account = await SocialAccount.findOneAndUpdate(
    { provider: req.body.provider, accountId: req.body.accountId || req.body.pageId || req.body.channelId || req.body.displayName },
    {
      $set: {
        provider: req.body.provider,
        displayName: req.body.displayName,
        accountId: req.body.accountId,
        pageId: req.body.pageId,
        channelId: req.body.channelId,
        handle: req.body.handle,
        status: req.body.status || "draft",
        scopes: Array.isArray(req.body.scopes) ? req.body.scopes : [],
        tokenRef: req.body.tokenRef,
        metadata: req.body.metadata,
        createdBy: req.userInfo?._id,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
  );
  res.status(201).json({ success: true, data: account });
});

const createDraft = asyncHandler(async (req, res) => {
  const post = await createSocialDraft({
    contentId: req.body.contentId,
    contentModel: req.body.contentModel || "Content",
    provider: req.body.provider || "facebook",
    format: req.body.format || "text",
    userId: req.userInfo?._id,
  });
  res.status(201).json({ success: true, data: post });
});

const createVideoDraftsFromRenderJob = asyncHandler(async (req, res) => {
  const result = await createDraftsFromRenderJob(req.params.id, {
    platforms: req.body.platforms,
    scheduledFor: req.body.scheduledFor,
    createPublishJobs: req.body.createPublishJobs !== false,
    dryRun: req.body.dryRun !== false,
    linkUrl: req.body.linkUrl,
    userId: req.userInfo?._id,
  });
  res.status(201).json({ success: true, data: result });
});

const listPosts = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.provider) filter.provider = req.query.provider;
  if (req.query.status) filter.status = req.query.status;
  const posts = await SocialPost.find(filter)
    .populate("assetRefs")
    .sort({ scheduledFor: 1, updatedAt: -1 })
    .limit(Math.min(100, Number(req.query.limit) || 50));
  res.json({ success: true, data: posts });
});

const updatePost = asyncHandler(async (req, res) => {
  const allowed = ["title", "caption", "hashtags", "linkUrl", "mediaUrls", "format", "approval", "metadata"];
  const update = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }
  const post = await SocialPost.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!post) return res.status(404).json({ success: false, message: "Social post not found" });
  return res.json({ success: true, data: post });
});

const publishPreview = asyncHandler(async (req, res) => {
  const post = await SocialPost.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: "Social post not found" });
  const preview = buildSocialPublishPreview(post, { dryRun: req.query.dryRun !== "false" });
  return res.json({ success: true, data: preview });
});

const preflightStatus = asyncHandler(async (req, res) => {
  return res.json({ success: true, data: globalPublishReadiness() });
});

const postPreflight = asyncHandler(async (req, res) => {
  const post = await SocialPost.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: "Social post not found" });
  const preflight = await buildPostPublishPreflight(post, {
    dryRun: req.query.dryRun !== "false",
    checkNetwork: req.query.checkNetwork === "true",
  });
  return res.json({ success: true, data: preflight });
});

const schedulePost = asyncHandler(async (req, res) => {
  const result = await scheduleSocialPost(req.params.id, {
    scheduledFor: req.body.scheduledFor,
    accountId: req.body.accountId,
    dryRun: req.body.dryRun !== false,
    userId: req.userInfo?._id,
  });
  res.status(201).json({ success: true, data: result });
});

const listJobs = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.provider) filter.provider = req.query.provider;
  const jobs = await SocialPublishJob.find(filter).populate("post").sort({ runAt: 1 }).limit(100);
  res.json({ success: true, data: jobs });
});

const runJob = asyncHandler(async (req, res) => {
  const job = await runPublishJob(req.params.id, { forceDryRun: req.body.forceDryRun !== false });
  res.json({ success: true, data: job });
});

const runUploadJob = asyncHandler(async (req, res) => {
  const job = await runSocialUploadJob(req.params.id, {
    forceDryRun: req.body.forceDryRun !== false,
    checkNetwork: req.body.checkNetwork === true,
  });
  res.json({ success: true, data: job });
});

const listAssets = asyncHandler(async (req, res) => {
  const assets = await GeneratedSocialAsset.find().sort({ createdAt: -1 }).limit(Math.min(100, Number(req.query.limit) || 50));
  res.json({ success: true, data: assets });
});

module.exports = {
  createDraft,
  createVideoDraftsFromRenderJob,
  listAccounts,
  listAssets,
  listJobs,
  listPosts,
  postPreflight,
  preflightStatus,
  publishPreview,
  runJob,
  runUploadJob,
  schedulePost,
  status,
  updatePost,
  upsertAccount,
};
