const { Content } = require("../models/content.model");
const News = require("../models/News");
const Report = require("../models/Report");
const SocialAccount = require("../models/SocialAccount");
const SocialPost = require("../models/SocialPost");
const SocialPublishJob = require("../models/SocialPublishJob");
const { buildCaption, buildHashtags, generateSocialAssets, getContentUrl } = require("./socialContent.service");
const { providerStatus, publishSocialPost } = require("./socialProvider.service");
const { assertSocialPostPublishReady, buildSocialPublishPreview } = require("./socialPublishValidation.service");

const modelMap = { Content, News, Report, Article: Content };

async function loadContent(contentId, contentModel = "Content") {
  const Model = modelMap[contentModel] || Content;
  const item = await Model.findById(contentId);
  if (!item) throw new Error("Content not found for social automation");
  return item;
}

async function createSocialDraft({ contentId, contentModel = "Content", provider = "facebook", format = "text", userId }) {
  const content = await loadContent(contentId, contentModel);
  const assets = await generateSocialAssets(content, { contentModel, targetProvider: provider, userId });
  const caption = assets.find((asset) => asset.kind === "caption")?.text || buildCaption(content, provider);
  const post = await SocialPost.create({
    contentRef: content._id,
    contentModel,
    provider,
    format,
    title: content.seoTitle || content.seo_title || content.title,
    caption,
    hashtags: buildHashtags(content),
    linkUrl: getContentUrl(content),
    mediaUrls: [content.ogImage || content.og_image || content.heroImage?.url || content.heroImage?.image_url].filter(Boolean),
    assetRefs: assets.map((asset) => asset._id),
    generatedBy: "local-template",
    createdBy: userId,
  });
  return post.populate("assetRefs");
}

async function scheduleSocialPost(postId, { scheduledFor, accountId, userId, dryRun = true } = {}) {
  const post = await SocialPost.findById(postId);
  if (!post) throw new Error("Social post not found");
  if (accountId) {
    const account = await SocialAccount.findById(accountId);
    if (!account) throw new Error("Social account not found");
    post.account = account._id;
  }
  post.status = scheduledFor ? "scheduled" : "draft";
  post.scheduledFor = scheduledFor ? new Date(scheduledFor) : undefined;
  await post.save();
  const job = await SocialPublishJob.create({
    post: post._id,
    provider: post.provider,
    runAt: post.scheduledFor || new Date(),
    dryRun,
    requestPayload: {
      title: post.title,
      caption: post.caption,
      mediaUrls: post.mediaUrls,
      linkUrl: post.linkUrl,
    },
    createdBy: userId,
  });
  return { post, job };
}

async function runPublishJob(jobId, { forceDryRun = true } = {}) {
  const job = await SocialPublishJob.findById(jobId).populate("post");
  if (!job) throw new Error("Publish job not found");
  job.status = "running";
  job.lockedAt = new Date();
  job.attempts += 1;
  await job.save();
  try {
    const dryRun = forceDryRun || job.dryRun || process.env.SOCIAL_PUBLISH_DRY_RUN !== "false";
    const validation = assertSocialPostPublishReady(job.post, { dryRun });
    job.requestPayload = {
      ...job.requestPayload,
      validation,
      preview: buildSocialPublishPreview(job.post, { dryRun }),
    };
    const result = await publishSocialPost(job.post, { dryRun });
    job.status = "succeeded";
    job.responsePayload = result;
    job.finishedAt = new Date();
    job.post.status = result.dryRun ? "scheduled" : "published";
    if (!result.dryRun) {
      job.post.platformPostId = result.platformPostId;
      job.post.publishedAt = new Date();
    }
    await Promise.all([job.save(), job.post.save()]);
    return job;
  } catch (error) {
    job.status = "failed";
    job.errorMessage = error.message;
    job.finishedAt = new Date();
    if (job.post) {
      job.post.status = "failed";
      job.post.failureReason = error.message;
      await job.post.save();
    }
    await job.save();
    throw error;
  }
}

module.exports = {
  buildSocialPublishPreview,
  createSocialDraft,
  loadContent,
  providerStatus,
  runPublishJob,
  scheduleSocialPost,
};
