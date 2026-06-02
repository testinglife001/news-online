const AiRenderJob = require("../models/AiRenderJob");
const GeneratedSocialAsset = require("../models/GeneratedSocialAsset");
const SocialPost = require("../models/SocialPost");
const SocialPublishJob = require("../models/SocialPublishJob");

function normalizePlatforms(platforms) {
  const values = Array.isArray(platforms) && platforms.length ? platforms : ["facebook", "youtube"];
  return [...new Set(values.map((item) => String(item).toLowerCase()).filter((item) => ["facebook", "youtube"].includes(item)))];
}

function outputUrl(output = {}) {
  return output.url || output.path || "";
}

function pickOutput(outputs = [], kind, predicate = () => true) {
  return outputs.find((output) => output.kind === kind && predicate(output));
}

function pickRenderedVideo(outputs = []) {
  return (
    pickOutput(outputs, "video", (output) => /voiceover|captioned|final-video|\.mp4/i.test(output.path || output.url || "")) ||
    pickOutput(outputs, "video")
  );
}

function pickThumbnail(outputs = []) {
  return pickOutput(outputs, "thumbnail") || pickOutput(outputs, "image");
}

function socialFormatFor(provider, project = {}) {
  if (provider === "youtube") return project.format === "short" || project.aspectRatio === "9:16" ? "short" : "video";
  return project.format === "reel" || project.aspectRatio === "9:16" ? "reel" : "video";
}

function captionFor(provider, project = {}) {
  const title = project.headline || project.title || "News update";
  const caption = project.caption || project.summary || project.hook || "";
  const disclosure = project.disclosure || "AI-assisted news brief. Editorial review required before publishing.";
  const hashtags = (project.hashtags || []).join(" ");
  const text = [title, caption, disclosure, hashtags].filter(Boolean).join("\n\n");
  return text.slice(0, provider === "youtube" ? 4800 : 1800);
}

function titleFor(provider, project = {}) {
  const title = project.headline || project.title || "News update";
  return provider === "youtube" ? title.slice(0, 100) : title.slice(0, 255);
}

async function loadSucceededRenderJob(renderJobId) {
  const job = await AiRenderJob.findById(renderJobId).populate("project");
  if (!job) throw new Error("Render job not found");
  if (job.status !== "succeeded") throw new Error("Render job must be succeeded before creating social video drafts");
  if (!job.project) throw new Error("Render job project is missing");
  return job;
}

async function createRenderedVideoAssets(job, { userId } = {}) {
  const video = pickRenderedVideo(job.outputs || []);
  if (!video || !outputUrl(video)) throw new Error("Render job does not contain a video output");
  const thumbnail = pickThumbnail(job.outputs || []);
  const project = job.project;
  const base = {
    contentRef: project.contentRef,
    contentModel: project.contentModel || "Content",
    provider: "render-worker",
    status: "ready",
    createdBy: userId,
  };
  const docs = [
    {
      ...base,
      kind: "video",
      title: `${project.title || "News"} rendered video`,
      url: outputUrl(video),
      mimeType: video.mimeType || "video/mp4",
      aspectRatio: project.aspectRatio,
      metadata: {
        renderJob: job._id,
        studioProject: project._id,
        outputPath: video.path,
        outputProvider: video.provider,
        outputMetadata: video.metadata,
      },
    },
  ];
  if (thumbnail && outputUrl(thumbnail)) {
    docs.push({
      ...base,
      kind: "thumbnail",
      title: `${project.title || "News"} rendered thumbnail`,
      url: outputUrl(thumbnail),
      mimeType: thumbnail.mimeType || "image/svg+xml",
      aspectRatio: project.aspectRatio,
      metadata: {
        renderJob: job._id,
        studioProject: project._id,
        outputPath: thumbnail.path,
      },
    });
  }
  return GeneratedSocialAsset.insertMany(docs);
}

async function createDraftsFromRenderJob(renderJobId, options = {}) {
  const job = await loadSucceededRenderJob(renderJobId);
  const project = job.project;
  const platforms = normalizePlatforms(options.platforms);
  const video = pickRenderedVideo(job.outputs || []);
  const videoUrl = outputUrl(video);
  const assets = await createRenderedVideoAssets(job, { userId: options.userId });
  const posts = await SocialPost.insertMany(platforms.map((provider) => ({
    contentRef: project.contentRef,
    contentModel: project.contentModel || "Content",
    renderJob: job._id,
    studioProject: project._id,
    provider,
    format: socialFormatFor(provider, project),
    status: options.scheduledFor ? "scheduled" : "draft",
    title: titleFor(provider, project),
    caption: captionFor(provider, project),
    hashtags: project.hashtags || [],
    linkUrl: options.linkUrl || "",
    mediaUrls: [videoUrl].filter(Boolean),
    assetRefs: assets.map((asset) => asset._id),
    scheduledFor: options.scheduledFor ? new Date(options.scheduledFor) : undefined,
    generatedBy: "ai-render-worker",
    metadata: {
      renderJob: job._id,
      studioProject: project._id,
      videoOutput: video,
      source: "Phase 17 Social Video Publishing Queue Integration",
    },
    createdBy: options.userId,
  })));

  const jobs = options.createPublishJobs === false ? [] : await SocialPublishJob.insertMany(posts.map((post) => ({
    post: post._id,
    provider: post.provider,
    runAt: post.scheduledFor || new Date(),
    dryRun: options.dryRun !== false,
    requestPayload: {
      title: post.title,
      caption: post.caption,
      mediaUrls: post.mediaUrls,
      linkUrl: post.linkUrl,
      renderJob: job._id,
      studioProject: project._id,
    },
    createdBy: options.userId,
  })));

  return { renderJob: job, assets, posts, jobs };
}

module.exports = {
  captionFor,
  createDraftsFromRenderJob,
  createRenderedVideoAssets,
  loadSucceededRenderJob,
  normalizePlatforms,
  pickRenderedVideo,
  socialFormatFor,
};
