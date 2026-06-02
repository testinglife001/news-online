const path = require("path");

function intFromEnv(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

module.exports = {
  exiftool: {
    taskTimeoutMillis: intFromEnv("EXIFTOOL_TIMEOUT_MS", 30000),
    explicitPath: process.env.EXIFTOOL_PATH || "",
  },
  io: {
    overwrite: process.env.METADATA_OVERWRITE !== "false",
    backupDir: process.env.METADATA_BACKUP_DIR || path.join(__dirname, "..", "backups"),
  },
  seo: {
    defaultLanguage: process.env.DEFAULT_IMAGE_LANGUAGE || "en",
    defaultLanguageName: process.env.DEFAULT_IMAGE_LANGUAGE_NAME || "English",
  },
};
