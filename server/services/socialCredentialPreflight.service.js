const axios = require("axios");
const { providerStatus } = require("./socialProvider.service");
const { buildSocialPublishPreview, validateSocialPostForProvider } = require("./socialPublishValidation.service");
const { publicUploadUrl } = require("./renderAssetDelivery.service");

const PROVIDER_ENV = {
  facebook: ["FACEBOOK_PAGE_ID", "FACEBOOK_PAGE_ACCESS_TOKEN"],
  youtube: ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN"],
};

function envValueState(key) {
  const value = process.env[key];
  return {
    key,
    present: Boolean(value),
    redacted: value ? `[set:${String(value).length}]` : "",
  };
}

function credentialReadiness(provider) {
  const required = PROVIDER_ENV[provider] || [];
  const env = required.map(envValueState);
  return {
    provider,
    configured: env.every((item) => item.present),
    requiredEnv: required,
    env,
    mode: providerStatus()[provider]?.mode || "dry-run",
  };
}

function globalPublishReadiness() {
  return {
    dryRunEnabled: process.env.SOCIAL_PUBLISH_DRY_RUN !== "false",
    reviewRequired: process.env.SOCIAL_REVIEW_REQUIRED !== "false",
    networkMediaChecksEnabled: process.env.SOCIAL_PREFLIGHT_CHECK_MEDIA_URLS === "true",
    mediaPublicBaseUrl: process.env.SOCIAL_MEDIA_PUBLIC_BASE_URL || process.env.PUBLIC_BASE_URL || process.env.BASE_URL || "",
    providers: {
      facebook: credentialReadiness("facebook"),
      youtube: credentialReadiness("youtube"),
    },
  };
}

function normalizeMediaUrl(url = "") {
  const value = String(url || "").trim();
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/uploads/")) {
    return publicUploadUrl(value);
  }
  return value;
}

async function checkMediaUrl(url, { checkNetwork = false } = {}) {
  const normalized = normalizeMediaUrl(url);
  const result = {
    originalUrl: url,
    normalizedUrl: normalized,
    publicHttpUrl: /^https?:\/\//i.test(normalized),
    reachable: null,
    status: null,
    error: "",
  };
  if (!result.publicHttpUrl || !checkNetwork) return result;
  try {
    const response = await axios.head(normalized, {
      timeout: Number(process.env.SOCIAL_PREFLIGHT_TIMEOUT_MS || 10000),
      maxRedirects: 3,
      validateStatus: () => true,
    });
    result.status = response.status;
    result.reachable = response.status >= 200 && response.status < 400;
  } catch (error) {
    result.reachable = false;
    result.error = error.message;
  }
  return result;
}

async function mediaReadinessForPost(post = {}, options = {}) {
  const urls = post.mediaUrls || [];
  const checkNetwork = options.checkNetwork === true || process.env.SOCIAL_PREFLIGHT_CHECK_MEDIA_URLS === "true";
  return Promise.all(urls.map((url) => checkMediaUrl(url, { checkNetwork })));
}

async function buildPostPublishPreflight(post = {}, options = {}) {
  const provider = post.provider;
  const dryRun = options.dryRun !== false;
  const liveValidation = validateSocialPostForProvider(post, { dryRun: false });
  const dryRunPreview = buildSocialPublishPreview(post, { dryRun: true });
  const media = await mediaReadinessForPost(post, options);
  const credentials = credentialReadiness(provider);
  const blocked = [
    ...liveValidation.errors,
    ...(!credentials.configured ? [`${provider} credentials are incomplete.`] : []),
    ...(process.env.SOCIAL_PUBLISH_DRY_RUN === "true" ? ["SOCIAL_PUBLISH_DRY_RUN=true blocks live publishing."] : []),
    ...media.filter((item) => !item.publicHttpUrl).map((item) => `Media URL is not public HTTP(S): ${item.originalUrl}`),
    ...media.filter((item) => item.reachable === false).map((item) => `Media URL is not reachable: ${item.normalizedUrl}`),
  ];
  return {
    provider,
    dryRun,
    readyForLivePublish: blocked.length === 0,
    blocked,
    credentials,
    media,
    validation: liveValidation,
    dryRunPreview,
    global: globalPublishReadiness(),
  };
}

module.exports = {
  buildPostPublishPreflight,
  checkMediaUrl,
  credentialReadiness,
  globalPublishReadiness,
  mediaReadinessForPost,
  normalizeMediaUrl,
};
