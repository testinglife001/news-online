const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const SocialPublishJob = require(path.join(root, "server/models/SocialPublishJob.js"));
const {
  buildFacebookVideoUploadRequest,
  buildUploadRequest,
  buildYouTubeResumableUploadRequest,
  uploadWorkerDryRun,
} = require(path.join(root, "server/services/socialUploadWorker.service.js"));

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertIncludes(relativePath, text, label = text) {
  const content = read(relativePath);
  if (!content.includes(text)) {
    throw new Error(`${relativePath} is missing ${label}`);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertExport(modulePath, exportName) {
  const mod = require(path.join(root, modulePath));
  if (typeof mod[exportName] === "undefined") {
    throw new Error(`${modulePath} is missing export: ${exportName}`);
  }
}

function assertScript(name) {
  const packageJson = require(path.join(root, "package.json"));
  if (!packageJson.scripts?.[name]) {
    throw new Error(`package.json is missing script: ${name}`);
  }
}

const originalEnv = {
  FACEBOOK_PAGE_ID: process.env.FACEBOOK_PAGE_ID,
  FACEBOOK_PAGE_ACCESS_TOKEN: process.env.FACEBOOK_PAGE_ACCESS_TOKEN,
  SOCIAL_UPLOAD_WORKER_DRY_RUN: process.env.SOCIAL_UPLOAD_WORKER_DRY_RUN,
  SOCIAL_UPLOAD_WORKER_ENABLE_LIVE: process.env.SOCIAL_UPLOAD_WORKER_ENABLE_LIVE,
};

async function run() {
  try {
    process.env.FACEBOOK_PAGE_ID = "12345";
    process.env.FACEBOOK_PAGE_ACCESS_TOKEN = "secret-token";
    process.env.SOCIAL_UPLOAD_WORKER_DRY_RUN = "true";
    process.env.SOCIAL_UPLOAD_WORKER_ENABLE_LIVE = "false";

    const facebookPost = {
      provider: "facebook",
      format: "reel",
      title: "Facebook upload worker",
      caption: "Dry-run upload worker validation.",
      mediaUrls: ["https://media.example.com/uploads/rendered/final-video.mp4"],
      approval: { status: "approved" },
    };
    const facebookRequest = buildFacebookVideoUploadRequest(facebookPost);
    assert(facebookRequest.endpoint.includes("/videos"), "Facebook upload worker must target /videos.");
    assert(facebookRequest.params.file_url === facebookPost.mediaUrls[0], "Facebook upload request must include file_url.");
    assert(facebookRequest.params.access_token === "[redacted]", "Facebook upload request must redact access token.");

    const youtubePost = {
      provider: "youtube",
      format: "video",
      title: "YouTube upload worker",
      caption: "Dry-run YouTube resumable upload validation.",
      hashtags: ["#News"],
      mediaUrls: ["https://media.example.com/uploads/rendered/final-video.mp4"],
      approval: { status: "approved" },
    };
    const youtubeRequest = await buildYouTubeResumableUploadRequest(youtubePost, { dryRun: true });
    assert(youtubeRequest.resumable === true, "YouTube upload worker must use resumable upload scaffold.");
    assert(youtubeRequest.endpoint.includes("uploadType=resumable"), "YouTube upload endpoint must be resumable.");
    assert(youtubeRequest.mediaUrl === youtubePost.mediaUrls[0], "YouTube upload request must include media URL.");
    assert((await buildUploadRequest(youtubePost, { dryRun: true })).provider === "youtube", "Upload request dispatcher should support YouTube.");
    assert(uploadWorkerDryRun() === true, "Upload worker dry-run should be enabled by default.");

    const uploadPaths = SocialPublishJob.schema.paths;
    for (const field of ["uploadStatus", "uploadSessionUri", "mediaUrl", "uploadPayload", "uploadResponse"]) {
      assert(uploadPaths[field], `SocialPublishJob schema missing ${field}.`);
    }
    const enumValues = uploadPaths.uploadStatus.enumValues;
    for (const state of ["queued", "uploading", "processing", "published", "failed"]) {
      assert(enumValues.includes(state), `uploadStatus enum missing ${state}.`);
    }

    assertIncludes("server/routes/socialAutomation.routes.js", 'router.post("/jobs/:id/upload-run"', "upload worker route");
    assertIncludes("server/controllers/socialAutomation.controller.js", "runSocialUploadJob", "upload worker controller hook");
    assertIncludes("server/.env.example", "SOCIAL_UPLOAD_WORKER_DRY_RUN=true", "upload worker dry-run env");
    assertIncludes("server/.env.example", "SOCIAL_UPLOAD_WORKER_ENABLE_LIVE=false", "upload worker live gate env");
    assertIncludes("README.md", "Live Social Upload Worker Foundation", "Phase 22 upload worker docs");
    assertExport("server/services/socialUploadWorker.service.js", "runSocialUploadJob");
    assertExport("server/services/socialUploadWorker.service.js", "buildFacebookVideoUploadRequest");
    assertExport("server/services/socialUploadWorker.service.js", "buildYouTubeResumableUploadRequest");
    assertScript("check:live-upload-worker");

    console.log("Prompt Phase 22 live upload worker checks passed.");
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

run().catch((error) => {
  console.error("Prompt Phase 22 live upload worker check failed:", error.message);
  process.exit(1);
});
