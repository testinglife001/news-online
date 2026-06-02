const axios = require("axios");
const SocialPublishJob = require("../models/SocialPublishJob");
const { buildFacebookPayload, buildYouTubePayload, providerStatus } = require("./socialProvider.service");
const { buildPostPublishPreflight } = require("./socialCredentialPreflight.service");
const { assertSocialPostPublishReady, isVideoPost } = require("./socialPublishValidation.service");
const { getYouTubeUploadAccessToken, youtubeOAuthStatus } = require("./youtubeOAuth.service");

function uploadWorkerDryRun(options = {}) {
  if (options.forceDryRun !== undefined) return options.forceDryRun !== false;
  return process.env.SOCIAL_UPLOAD_WORKER_DRY_RUN !== "false" || process.env.SOCIAL_PUBLISH_DRY_RUN !== "false";
}

function assertVideoUploadJob(job = {}) {
  if (!job.post) throw new Error("Upload worker job is missing populated post");
  if (!isVideoPost(job.post)) throw new Error("Upload worker only handles video, reel, and short posts");
  if (!job.post.mediaUrls?.[0]) throw new Error("Upload worker requires a video media URL");
}

function buildFacebookVideoUploadRequest(post = {}) {
  const payload = buildFacebookPayload(post);
  if (!payload.endpoint.includes("/videos")) {
    throw new Error("Facebook video upload worker requires a video payload");
  }
  return {
    provider: "facebook",
    method: "POST",
    endpoint: payload.endpoint,
    params: {
      ...payload.params,
      access_token: payload.params.access_token ? "[redacted]" : "",
    },
    mediaUrl: payload.params.file_url,
  };
}

async function buildYouTubeResumableUploadRequest(post = {}, options = {}) {
  const payload = buildYouTubePayload(post);
  const endpoint = process.env.YOUTUBE_RESUMABLE_UPLOAD_URL || "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status";
  const token = await getYouTubeUploadAccessToken({ dryRun: options.dryRun !== false });
  return {
    provider: "youtube",
    method: "POST",
    endpoint,
    headers: {
      Authorization: token.authorizationHeader,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": "video/mp4",
    },
    body: {
      snippet: payload.snippet,
      status: payload.status,
    },
    mediaUrl: payload.mediaUrl,
    oauth: {
      dryRun: token.dryRun,
      configured: youtubeOAuthStatus().configured,
      expiresIn: token.expiresIn,
    },
    resumable: true,
  };
}

async function buildUploadRequest(post = {}, options = {}) {
  if (post.provider === "facebook") return buildFacebookVideoUploadRequest(post);
  if (post.provider === "youtube") return buildYouTubeResumableUploadRequest(post, options);
  throw new Error(`Unsupported upload provider: ${post.provider}`);
}

function appendUploadEvent(job, status, message, dryRun) {
  if (!Array.isArray(job.uploadEvents)) job.uploadEvents = [];
  job.uploadEvents.push({ status, message, dryRun, at: new Date() });
}

async function saveJob(job) {
  if (typeof job.save === "function") await job.save();
}

async function savePost(post) {
  if (post && typeof post.save === "function") await post.save();
}

async function runFacebookUpload(job, uploadRequest, { dryRun }) {
  if (dryRun || !providerStatus().facebook.configured || process.env.SOCIAL_UPLOAD_WORKER_ENABLE_LIVE !== "true") {
    return {
      dryRun: true,
      uploadStatus: "processing",
      provider: "facebook",
      request: uploadRequest,
      message: "Facebook video upload dry-run prepared.",
    };
  }
  const payload = buildFacebookPayload(job.post);
  const response = await axios.post(payload.endpoint, null, {
    params: payload.params,
    timeout: Number(process.env.SOCIAL_UPLOAD_WORKER_TIMEOUT_MS || 60000),
  });
  return {
    dryRun: false,
    uploadStatus: "published",
    provider: "facebook",
    platformPostId: response.data?.id,
    response: response.data,
  };
}

async function runYouTubeUpload(job, uploadRequest, { dryRun }) {
  if (dryRun || !providerStatus().youtube.configured || process.env.SOCIAL_UPLOAD_WORKER_ENABLE_LIVE !== "true") {
    return {
      dryRun: true,
      uploadStatus: "processing",
      provider: "youtube",
      request: uploadRequest,
      message: "YouTube resumable upload dry-run prepared. Live upload requires OAuth access-token refresh worker.",
    };
  }
  throw new Error("YouTube live resumable upload is scaffolded but not enabled by this worker foundation.");
}

async function runSocialUploadJob(jobId, options = {}) {
  const job = await SocialPublishJob.findById(jobId).populate("post");
  if (!job) throw new Error("Social publish job not found");
  return runSocialUploadJobDocument(job, options);
}

async function runSocialUploadJobDocument(job, options = {}) {
  assertVideoUploadJob(job);

  const dryRun = uploadWorkerDryRun(options);
  const preflight = await buildPostPublishPreflight(job.post, { dryRun, checkNetwork: options.checkNetwork === true });
  assertSocialPostPublishReady(job.post, { dryRun });
  const uploadRequest = await buildUploadRequest(job.post, { dryRun });

  job.status = "running";
  job.uploadStatus = "uploading";
  job.lockedAt = new Date();
  job.attempts += 1;
  job.mediaUrl = job.post.mediaUrls[0];
  job.uploadPayload = { preflight, uploadRequest };
  appendUploadEvent(job, "uploading", "Upload worker started.", dryRun);
  await saveJob(job);

  try {
    const result = job.provider === "facebook"
      ? await runFacebookUpload(job, uploadRequest, { dryRun })
      : await runYouTubeUpload(job, uploadRequest, { dryRun });

    job.uploadStatus = result.uploadStatus || (result.dryRun ? "processing" : "published");
    job.status = "succeeded";
    job.uploadResponse = result;
    job.responsePayload = result;
    job.finishedAt = new Date();
    appendUploadEvent(job, job.uploadStatus, result.message || "Upload worker completed.", dryRun);
    if (!result.dryRun) {
      job.post.status = "published";
      job.post.platformPostId = result.platformPostId;
      job.post.publishedAt = new Date();
    } else {
      job.post.status = "scheduled";
    }
    await Promise.all([saveJob(job), savePost(job.post)]);
    return job;
  } catch (error) {
    job.status = "failed";
    job.uploadStatus = "failed";
    job.errorMessage = error.message;
    job.finishedAt = new Date();
    appendUploadEvent(job, "failed", error.message, dryRun);
    if (job.post) {
      job.post.status = "failed";
      job.post.failureReason = error.message;
      await savePost(job.post);
    }
    await saveJob(job);
    throw error;
  }
}

module.exports = {
  appendUploadEvent,
  assertVideoUploadJob,
  buildFacebookVideoUploadRequest,
  buildUploadRequest,
  buildYouTubeResumableUploadRequest,
  runSocialUploadJob,
  runSocialUploadJobDocument,
  uploadWorkerDryRun,
};
