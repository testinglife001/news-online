const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

const {
  buildFacebookPayload,
  buildYouTubePayload,
  publishSocialPost,
} = require(path.join(root, "server/services/socialProvider.service.js"));
const {
  assertSocialPostPublishReady,
  buildSocialPublishPreview,
  validateSocialPostForProvider,
} = require(path.join(root, "server/services/socialPublishValidation.service.js"));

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

function assertScript(name) {
  const packageJson = require(path.join(root, "package.json"));
  if (!packageJson.scripts?.[name]) {
    throw new Error(`package.json is missing script: ${name}`);
  }
}

async function run() {
  const originalEnv = {
    SOCIAL_REVIEW_REQUIRED: process.env.SOCIAL_REVIEW_REQUIRED,
    SOCIAL_PUBLISH_DRY_RUN: process.env.SOCIAL_PUBLISH_DRY_RUN,
  };

  try {
    process.env.SOCIAL_REVIEW_REQUIRED = "true";
    process.env.SOCIAL_PUBLISH_DRY_RUN = "true";

    const facebookVideo = {
      provider: "facebook",
      format: "reel",
      title: "Runtime validation",
      caption: "Validated dry-run Facebook reel.",
      hashtags: ["#News", "#AI"],
      mediaUrls: ["https://cdn.example.com/rendered-video.mp4"],
      approval: { status: "pending" },
    };
    const facebookPayload = buildFacebookPayload(facebookVideo);
    assert(facebookPayload.endpoint.includes("/videos"), "Facebook video posts must use the videos endpoint.");
    assert(facebookPayload.params.file_url === facebookVideo.mediaUrls[0], "Facebook video payload must include file_url.");

    const youtubeShort = {
      provider: "youtube",
      format: "short",
      title: "Runtime validation short",
      caption: "Validated dry-run YouTube short.",
      hashtags: ["#News", "#Shorts"],
      mediaUrls: ["https://cdn.example.com/rendered-short.mp4"],
      approval: { status: "approved" },
    };
    const youtubePayload = buildYouTubePayload(youtubeShort);
    assert(youtubePayload.mediaUrl === youtubeShort.mediaUrls[0], "YouTube payload must include the media URL.");
    assert(youtubePayload.snippet.title.length <= 100, "YouTube title must satisfy platform length rules.");

    const dryRunValidation = validateSocialPostForProvider(facebookVideo, { dryRun: true });
    assert(dryRunValidation.valid, "Dry-run validation should allow pending approval with warning.");
    assert(dryRunValidation.warnings.length > 0, "Dry-run validation should warn about pending approval.");

    const liveValidation = validateSocialPostForProvider(facebookVideo, { dryRun: false });
    assert(!liveValidation.valid, "Live validation must fail without editorial approval.");
    assert(liveValidation.errors.some((error) => /approval/i.test(error)), "Live validation must report approval error.");

    const preview = buildSocialPublishPreview(youtubeShort, { dryRun: true });
    assert(preview.validation.valid, "Approved YouTube dry-run preview should be valid.");
    assert(preview.mediaUrls[0] === youtubeShort.mediaUrls[0], "Publish preview must expose media URLs.");

    const dryRunResult = await publishSocialPost(youtubeShort, { dryRun: true });
    assert(dryRunResult.dryRun === true, "Provider dry-run must not call live publishing.");
    assert(dryRunResult.request.mediaUrl === youtubeShort.mediaUrls[0], "Dry-run result must include YouTube media URL.");

    let blocked = false;
    try {
      assertSocialPostPublishReady(facebookVideo, { dryRun: false });
    } catch (error) {
      blocked = /approval|SOCIAL_PUBLISH_DRY_RUN/i.test(error.message);
    }
    assert(blocked, "Live publish readiness should block unapproved or globally dry-run posts.");

    assertIncludes("server/routes/socialAutomation.routes.js", 'router.get("/posts/:id/publish-preview"', "publish preview route");
    assertIncludes("server/services/socialAutomation.service.js", "assertSocialPostPublishReady", "publish readiness guard");
    assertIncludes("README.md", "Prompt Phase 18", "Prompt Phase 18 documentation");
    assertScript("check:social-publish-runtime");

    console.log("Prompt Phase 18 social publisher runtime checks passed.");
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

run().catch((error) => {
  console.error("Prompt Phase 18 social publisher runtime check failed:", error.message);
  process.exit(1);
});
