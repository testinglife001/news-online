const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const {
  buildYouTubeTokenRefreshRequest,
  getYouTubeUploadAccessToken,
  refreshYouTubeAccessToken,
  youtubeOAuthStatus,
} = require(path.join(root, "server/services/youtubeOAuth.service.js"));
const { buildYouTubeResumableUploadRequest } = require(path.join(root, "server/services/socialUploadWorker.service.js"));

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

async function run() {
  const originalEnv = {
    YOUTUBE_CLIENT_ID: process.env.YOUTUBE_CLIENT_ID,
    YOUTUBE_CLIENT_SECRET: process.env.YOUTUBE_CLIENT_SECRET,
    YOUTUBE_REFRESH_TOKEN: process.env.YOUTUBE_REFRESH_TOKEN,
    YOUTUBE_OAUTH_LIVE_REFRESH: process.env.YOUTUBE_OAUTH_LIVE_REFRESH,
  };

  try {
    process.env.YOUTUBE_CLIENT_ID = "youtube-client-id";
    process.env.YOUTUBE_CLIENT_SECRET = "youtube-client-secret";
    process.env.YOUTUBE_REFRESH_TOKEN = "youtube-refresh-token";
    process.env.YOUTUBE_OAUTH_LIVE_REFRESH = "false";

    const status = youtubeOAuthStatus();
    assert(status.configured === true, "YouTube OAuth should report configured when all env values are present.");
    assert(status.liveRefreshEnabled === false, "YouTube OAuth live refresh should be disabled by default.");
    assert(status.env.YOUTUBE_CLIENT_SECRET !== "youtube-client-secret", "YouTube client secret must be redacted.");

    const request = buildYouTubeTokenRefreshRequest();
    assert(request.endpoint.includes("oauth2.googleapis.com/token"), "Token refresh endpoint should default to Google OAuth token URL.");
    assert(request.body.grant_type === "refresh_token", "Token refresh request must use refresh_token grant.");
    assert(request.redactedBody.refresh_token !== "youtube-refresh-token", "Refresh token must be redacted in review payload.");

    const refresh = await refreshYouTubeAccessToken({ dryRun: true });
    assert(refresh.dryRun === true, "Refresh token scaffold should dry-run by default.");
    assert(refresh.accessToken === "youtube-oauth-dry-run-access-token", "Dry-run refresh should return placeholder access token.");
    assert(refresh.request.body.client_secret !== "youtube-client-secret", "Dry-run refresh request must be redacted.");

    const token = await getYouTubeUploadAccessToken({ dryRun: true });
    assert(token.authorizationHeader === "Bearer [oauth-access-token]", "Upload token should expose redacted Authorization header in dry-run.");

    const uploadRequest = await buildYouTubeResumableUploadRequest({
      provider: "youtube",
      format: "video",
      title: "OAuth scaffold validation",
      caption: "Dry-run OAuth upload validation.",
      hashtags: ["#News"],
      mediaUrls: ["https://media.example.com/uploads/rendered/final-video.mp4"],
    }, { dryRun: true });
    assert(uploadRequest.headers.Authorization === "Bearer [oauth-access-token]", "YouTube upload request should use OAuth scaffold authorization header.");
    assert(uploadRequest.oauth.dryRun === true, "YouTube upload request should include OAuth dry-run metadata.");

    assertIncludes("server/services/socialUploadWorker.service.js", "getYouTubeUploadAccessToken", "upload worker OAuth token integration");
    assertIncludes("server/.env.example", "YOUTUBE_OAUTH_LIVE_REFRESH=false", "YouTube OAuth live refresh env");
    assertIncludes("README.md", "OAuth Token Refresh Scaffold for YouTube Uploads", "Phase 24 docs");
    assertExport("server/services/youtubeOAuth.service.js", "buildYouTubeTokenRefreshRequest");
    assertExport("server/services/youtubeOAuth.service.js", "refreshYouTubeAccessToken");
    assertExport("server/services/youtubeOAuth.service.js", "getYouTubeUploadAccessToken");
    assertScript("check:youtube-oauth");

    console.log("Prompt Phase 24 YouTube OAuth scaffold checks passed.");
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

run().catch((error) => {
  console.error("Prompt Phase 24 YouTube OAuth scaffold check failed:", error.message);
  process.exit(1);
});
