const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const SocialPublishJob = require(path.join(root, "server/models/SocialPublishJob.js"));
const { runSocialUploadJobDocument } = require(path.join(root, "server/services/socialUploadWorker.service.js"));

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

function fakePost(provider) {
  return {
    provider,
    format: provider === "facebook" ? "reel" : "video",
    status: "scheduled",
    title: `${provider} upload runtime`,
    caption: "Upload worker runtime dry-run validation.",
    hashtags: ["#News", "#DryRun"],
    mediaUrls: ["https://media.example.com/uploads/rendered/final-video.mp4"],
    approval: { status: "approved" },
    saveCalls: 0,
    async save() {
      this.saveCalls += 1;
      return this;
    },
  };
}

function fakeJob(provider) {
  return {
    post: fakePost(provider),
    provider,
    status: "queued",
    uploadStatus: "queued",
    attempts: 0,
    dryRun: true,
    uploadEvents: [],
    saveCalls: 0,
    async save() {
      this.saveCalls += 1;
      return this;
    },
  };
}

async function run() {
  const originalEnv = {
    SOCIAL_UPLOAD_WORKER_DRY_RUN: process.env.SOCIAL_UPLOAD_WORKER_DRY_RUN,
    SOCIAL_UPLOAD_WORKER_ENABLE_LIVE: process.env.SOCIAL_UPLOAD_WORKER_ENABLE_LIVE,
    SOCIAL_PUBLISH_DRY_RUN: process.env.SOCIAL_PUBLISH_DRY_RUN,
    SOCIAL_REVIEW_REQUIRED: process.env.SOCIAL_REVIEW_REQUIRED,
    FACEBOOK_PAGE_ID: process.env.FACEBOOK_PAGE_ID,
    FACEBOOK_PAGE_ACCESS_TOKEN: process.env.FACEBOOK_PAGE_ACCESS_TOKEN,
    YOUTUBE_REFRESH_TOKEN: process.env.YOUTUBE_REFRESH_TOKEN,
  };

  try {
    process.env.SOCIAL_UPLOAD_WORKER_DRY_RUN = "true";
    process.env.SOCIAL_UPLOAD_WORKER_ENABLE_LIVE = "false";
    process.env.SOCIAL_PUBLISH_DRY_RUN = "true";
    process.env.SOCIAL_REVIEW_REQUIRED = "true";
    process.env.FACEBOOK_PAGE_ID = "12345";
    process.env.FACEBOOK_PAGE_ACCESS_TOKEN = "secret-token";
    process.env.YOUTUBE_REFRESH_TOKEN = "refresh-token";

    const facebookJob = await runSocialUploadJobDocument(fakeJob("facebook"), { forceDryRun: true });
    assert(facebookJob.status === "succeeded", "Facebook dry-run upload job should succeed.");
    assert(facebookJob.uploadStatus === "processing", "Facebook dry-run upload should end in processing state.");
    assert(facebookJob.uploadPayload.uploadRequest.endpoint.includes("/videos"), "Facebook upload request should use videos endpoint.");
    assert(facebookJob.uploadPayload.uploadRequest.params.access_token === "[redacted]", "Facebook token should be redacted.");
    assert(facebookJob.uploadResponse.dryRun === true, "Facebook upload response should be dry-run.");
    assert(facebookJob.uploadEvents.map((event) => event.status).join(">") === "uploading>processing", "Facebook upload lifecycle should be uploading>processing.");
    assert(facebookJob.saveCalls >= 2, "Facebook fake job should be saved during lifecycle.");
    assert(facebookJob.post.saveCalls >= 1, "Facebook fake post should be saved during lifecycle.");

    const youtubeJob = await runSocialUploadJobDocument(fakeJob("youtube"), { forceDryRun: true });
    assert(youtubeJob.status === "succeeded", "YouTube dry-run upload job should succeed.");
    assert(youtubeJob.uploadStatus === "processing", "YouTube dry-run upload should end in processing state.");
    assert(youtubeJob.uploadPayload.uploadRequest.resumable === true, "YouTube upload request should be resumable.");
    assert(youtubeJob.uploadPayload.uploadRequest.headers.Authorization === "Bearer [oauth-access-token]", "YouTube auth header should be redacted.");
    assert(youtubeJob.uploadResponse.dryRun === true, "YouTube upload response should be dry-run.");
    assert(youtubeJob.uploadEvents.map((event) => event.status).join(">") === "uploading>processing", "YouTube upload lifecycle should be uploading>processing.");

    const uploadPaths = SocialPublishJob.schema.paths;
    assert(uploadPaths.uploadEvents, "SocialPublishJob schema should include uploadEvents.");
    assertIncludes("server/services/socialUploadWorker.service.js", "runSocialUploadJobDocument", "document-level upload worker runner");
    assertIncludes("server/services/socialUploadWorker.service.js", "appendUploadEvent", "upload event lifecycle logging");
    assertIncludes("README.md", "Upload Worker Runtime Dry-Run Integration Test", "Phase 23 upload runtime docs");
    assertExport("server/services/socialUploadWorker.service.js", "runSocialUploadJobDocument");
    assertExport("server/services/socialUploadWorker.service.js", "appendUploadEvent");
    assertScript("check:upload-worker-runtime");

    console.log("Prompt Phase 23 upload worker runtime checks passed.");
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

run().catch((error) => {
  console.error("Prompt Phase 23 upload worker runtime check failed:", error.message);
  process.exit(1);
});
