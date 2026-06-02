const path = require("path");

const required = ["MONGO_URI", "JWT_SECRET"];
const productionRequired = ["CLIENT_URL"];
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads");
const envAliases = {
  cloudinaryCloudName: ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_NAME"],
  cloudinaryApiKey: ["CLOUDINARY_API_KEY", "CLOUDINARY_KEY"],
  cloudinaryApiSecret: ["CLOUDINARY_API_SECRET", "CLOUDINARY_SECRET"],
  siteUrl: ["SITE_URL", "BASE_URL", "PUBLIC_BASE_URL"],
  siteName: ["SITE_NAME", "DEFAULT_ORGANIZATION"],
  googleAnalyticsId: ["GOOGLE_ANALYTICS_ID", "GA_ID"],
  googleSiteVerification: ["GOOGLE_SITE_VERIFICATION"],
  bingSiteVerification: ["BING_SITE_VERIFICATION"],
  baiduSiteVerification: ["BAIDU_SITE_VERIFICATION"],
  yandexSiteVerification: ["YANDEX_SITE_VERIFICATION"],
  indexNowKey: ["INDEXNOW_KEY"],
};

const getEnv = (...keys) => {
  for (const key of keys.flat()) {
    const value = process.env[key];
    if (String(value || "").trim()) return value;
  }
  return "";
};

const getPublicSiteUrl = () => getEnv(envAliases.siteUrl);
const parsePositiveInteger = (key, fallback) => {
  const raw = process.env[key];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${key} must be a positive number`);
  }
  return value;
};

const validateEnv = () => {
  const missing = required.filter((key) => !String(process.env[key] || "").trim());

  if (process.env.NODE_ENV === "production") {
    missing.push(
      ...productionRequired.filter((key) => !String(process.env[key] || "").trim())
    );
  }

  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  if (process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters for production readiness");
  }

  const cloudinary = {
    cloudName: getEnv(envAliases.cloudinaryCloudName),
    apiKey: getEnv(envAliases.cloudinaryApiKey),
    apiSecret: getEnv(envAliases.cloudinaryApiSecret),
  };

  if (!cloudinary.cloudName || !cloudinary.apiKey || !cloudinary.apiSecret) {
    console.warn("Cloudinary env vars are incomplete; image uploads will fail until configured.");
  }

  return {
    port: process.env.PORT || 5000,
    uploadDir,
    clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
    siteUrl: getPublicSiteUrl(),
    siteName: getEnv(envAliases.siteName) || "News Online",
    cloudinary,
    webmasterVerification: {
      google: getEnv(envAliases.googleSiteVerification),
      bing: getEnv(envAliases.bingSiteVerification),
      baidu: getEnv(envAliases.baiduSiteVerification),
      yandex: getEnv(envAliases.yandexSiteVerification),
    },
    googleAnalyticsId: getEnv(envAliases.googleAnalyticsId),
    indexNowKey: getEnv(envAliases.indexNowKey),
    publishCron: process.env.PUBLISH_CRON || "0 * * * *",
    cmsPublicCacheTtlMs: parsePositiveInteger("CMS_PUBLIC_CACHE_TTL_MS", 60000),
    maxUploadBytes: parsePositiveInteger("MAX_UPLOAD_BYTES", 5 * 1024 * 1024),
  };
};

module.exports = {
  envAliases,
  getEnv,
  getPublicSiteUrl,
  validateEnv,
};
