const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

const {
  buildPostPublishPreflight,
  credentialReadiness,
  globalPublishReadiness,
  normalizeMediaUrl,
} = require(path.join(root, "server/services/socialCredentialPreflight.service.js"));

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
    FACEBOOK_PAGE_ID: process.env.FACEBOOK_PAGE_ID,
    FACEBOOK_PAGE_ACCESS_TOKEN: process.env.FACEBOOK_PAGE_ACCESS_TOKEN,
    SOCIAL_MEDIA_PUBLIC_BASE_URL: process.env.SOCIAL_MEDIA_PUBLIC_BASE_URL,
    SOCIAL_PUBLISH_DRY_RUN: process.env.SOCIAL_PUBLISH_DRY_RUN,
    SOCIAL_REVIEW_REQUIRED: process.env.SOCIAL_REVIEW_REQUIRED,
  };

  try {
    process.env.FACEBOOK_PAGE_ID = "123456";
    process.env.FACEBOOK_PAGE_ACCESS_TOKEN = "secret-token-value";
    process.env.SOCIAL_MEDIA_PUBLIC_BASE_URL = "https://cdn.example.com";
    process.env.SOCIAL_PUBLISH_DRY_RUN = "true";
    process.env.SOCIAL_REVIEW_REQUIRED = "true";

    const facebook = credentialReadiness("facebook");
    assert(facebook.configured, "Facebook credentials should be detected as configured.");
    assert(facebook.env.find((item) => item.key === "FACEBOOK_PAGE_ACCESS_TOKEN").redacted !== "secret-token-value", "Credentials must be redacted.");

    const normalized = normalizeMediaUrl("/uploads/rendered/video.mp4");
    assert(normalized === "https://cdn.example.com/uploads/rendered/video.mp4", "Local upload URL should normalize to public media base.");

    const global = globalPublishReadiness();
    assert(global.dryRunEnabled === true, "Global readiness should report dry-run mode.");
    assert(global.providers.facebook.configured === true, "Global readiness should include provider credential state.");

    const post = {
      provider: "facebook",
      format: "reel",
      title: "Preflight post",
      caption: "Preflight validation",
      mediaUrls: ["/uploads/rendered/video.mp4"],
      approval: { status: "approved" },
    };
    const preflight = await buildPostPublishPreflight(post, { checkNetwork: false });
    assert(preflight.readyForLivePublish === false, "Preflight should block live publish when global dry-run is enabled.");
    assert(preflight.blocked.some((item) => item.includes("SOCIAL_PUBLISH_DRY_RUN")), "Preflight must report global dry-run blocker.");
    assert(preflight.media[0].normalizedUrl === normalized, "Preflight must expose normalized media URL.");

    assertIncludes("server/routes/socialAutomation.routes.js", 'router.get("/preflight"', "global social preflight route");
    assertIncludes("server/routes/socialAutomation.routes.js", 'router.get("/posts/:id/preflight"', "post social preflight route");
    assertIncludes("server/.env.example", "SOCIAL_MEDIA_PUBLIC_BASE_URL=", "social media public base env");
    assertIncludes("server/.env.example", "SOCIAL_PREFLIGHT_CHECK_MEDIA_URLS=false", "social media network preflight toggle");
    assertIncludes("README.md", "Prompt Phase 19", "Prompt Phase 19 documentation");
    assertExport("server/services/socialCredentialPreflight.service.js", "buildPostPublishPreflight");
    assertExport("server/services/socialCredentialPreflight.service.js", "globalPublishReadiness");
    assertScript("check:social-preflight");

    console.log("Prompt Phase 19 live provider preflight checks passed.");
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

run().catch((error) => {
  console.error("Prompt Phase 19 live provider preflight check failed:", error.message);
  process.exit(1);
});
