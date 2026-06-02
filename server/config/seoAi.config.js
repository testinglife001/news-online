const DEFAULT_OPENROUTER_MODELS = [
  "openrouter/free",
  "meta-llama/llama-3.2-3b-instruct:free",
  "mistralai/mistral-7b-instruct:free",
];

const DEFAULT_GROQ_MODELS = ["llama-3.1-8b-instant", "llama3-70b-8192", "mixtral-8x7b-32768"];
const DEFAULT_GEMINI_MODEL = "gemini-2.0-flash";

function parseList(value, fallback = []) {
  const raw = typeof value === "string" ? value : Array.isArray(value) ? value.join(",") : "";
  const items = raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length ? items : fallback;
}

module.exports = {
  enabled: process.env.AI_SEO_ENABLED !== "false",
  provider: (process.env.AI_SEO_PROVIDER || "auto").trim().toLowerCase(),
  timeoutMs: Number(process.env.AI_SEO_TIMEOUT_MS || 12000),
  retries: Number(process.env.AI_SEO_RETRIES || 1),
  site: {
    name: process.env.SITE_NAME || "News Online",
    publisher: process.env.DEFAULT_IMAGE_PUBLISHER || process.env.SITE_NAME || "News Online",
    organization: process.env.DEFAULT_IMAGE_ORGANIZATION || process.env.SITE_NAME || "News Online",
    copyrightOwner: process.env.DEFAULT_IMAGE_COPYRIGHT_OWNER || process.env.SITE_NAME || "News Online",
    copyrightUrl: process.env.DEFAULT_IMAGE_COPYRIGHT_URL || process.env.SITE_URL || "",
    licenseUrl: process.env.DEFAULT_IMAGE_LICENSE_URL || "",
  },
  openrouter: {
    apiKey: process.env.OPENROUTER_API_KEY || "",
    baseUrl: process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1/chat/completions",
    models: parseList(process.env.OPENROUTER_MODELS, DEFAULT_OPENROUTER_MODELS),
  },
  groq: {
    apiKey: process.env.GROQ_API_KEY || "",
    baseUrl: process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1/chat/completions",
    models: parseList(process.env.GROQ_MODELS, DEFAULT_GROQ_MODELS),
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "",
    baseUrl: process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/models",
    model: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
  },
};
