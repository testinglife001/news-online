const fs = require("fs/promises");
const path = require("path");
const { execFileSync } = require("child_process");
const axios = require("axios");
const {
  buildMvpNewsPackage,
  FREE_PROVIDER_CATALOG,
  selectProviders,
} = require("./aiNewsMvp.service");

function liveCallsEnabled(options = {}) {
  return Boolean(options.live || process.env.AI_PROVIDER_LIVE_CALLS === "true");
}

function envSet(key) {
  return Boolean(process.env[key]);
}

function redact(key) {
  const value = process.env[key];
  if (!value) return "";
  return `[set:${value.length}]`;
}

function commandExists(command) {
  if (!command) return false;
  try {
    const lookup = process.platform === "win32" ? "where" : "which";
    execFileSync(lookup, [command], { stdio: "ignore", timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

function providerCatalogEntry(kind, id) {
  return (FREE_PROVIDER_CATALOG[kind] || []).find((item) => item.id === id) || { id, name: id };
}

function providerReadiness(kind, id) {
  const entry = providerCatalogEntry(kind, id);
  const envReady = entry.env ? envSet(entry.env) : true;
  const cliCommand = {
    "edge-tts": process.env.EDGE_TTS_COMMAND || "edge-tts",
    piper: process.env.PIPER_COMMAND || "piper",
    "kokoro-local": process.env.KOKORO_COMMAND || "kokoro",
    "coqui-local": process.env.COQUI_TTS_COMMAND || "tts",
    "ollama-local": process.env.OLLAMA_COMMAND || "ollama",
    sadtalker: process.env.SADTALKER_COMMAND || "python",
    wav2lip: process.env.WAV2LIP_COMMAND || "python",
    ffmpeg: process.env.FFMPEG_PATH || "ffmpeg",
  }[id];
  const cliReady = cliCommand ? commandExists(cliCommand) : true;
  const configured = entry.mode === "offline" || entry.mode === "local-library" || (envReady && cliReady);
  return {
    id,
    name: entry.name || id,
    kind,
    configured,
    mode: entry.mode || "api",
    freeTier: Boolean(entry.freeTier),
    creditCardUsuallyRequired: Boolean(entry.creditCardUsuallyRequired),
    env: entry.env,
    envRedacted: entry.env ? redact(entry.env) : undefined,
    command: cliCommand,
    commandAvailable: cliCommand ? cliReady : undefined,
    missing: [
      entry.env && !envReady ? entry.env : "",
      cliCommand && !cliReady ? cliCommand : "",
    ].filter(Boolean),
  };
}

function providerCatalogReadiness() {
  return Object.fromEntries(
    Object.entries(FREE_PROVIDER_CATALOG).map(([kind, entries]) => [
      kind,
      entries.map((entry) => ({
        ...entry,
        readiness: providerReadiness(kind, entry.id),
      })),
    ])
  );
}

function providerPreflight(overrides = {}) {
  const selected = selectProviders(overrides);
  return {
    liveCallsEnabled: process.env.AI_PROVIDER_LIVE_CALLS === "true",
    selected,
    text: providerReadiness("text", selected.text),
    image: providerReadiness("image", selected.image),
    voice: providerReadiness("voice", selected.voice),
    avatar: providerReadiness("avatar", selected.avatar),
    assembly: providerReadiness("assembly", selected.assembly),
    catalog: providerCatalogReadiness(),
  };
}

function buildPrompt({ headline, source, presenter = "Nira AI", lang = "bn,en" }) {
  return [
    "Generate a factual 45-60 second virtual news presenter package.",
    `Headline: ${headline}`,
    `Source URL: ${source}`,
    `Presenter: ${presenter}`,
    `Languages: ${lang}`,
    "Return JSON with keys: script, caption, socialCaptions.",
    "Require source verification and AI presenter disclosure. Do not add unverified facts.",
  ].join("\n");
}

async function callGroq(prompt) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is required for groq-llama3.");
  const baseUrl = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1";
  const model = process.env.GROQ_MODEL || process.env.GROQ_MODELS?.split(",")[0] || "llama3-8b-8192";
  const response = await axios.post(
    `${baseUrl.replace(/\/$/, "")}/chat/completions`,
    {
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      response_format: { type: "json_object" },
    },
    { headers: { Authorization: `Bearer ${apiKey}` }, timeout: Number(process.env.AI_PROVIDER_TIMEOUT_MS) || 30000 }
  );
  return response.data?.choices?.[0]?.message?.content || "";
}

async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is required for gemini-flash.");
  const model = process.env.GEMINI_MODEL || "gemini-1.5-flash";
  const baseUrl = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta";
  const response = await axios.post(
    `${baseUrl.replace(/\/$/, "")}/models/${model}:generateContent?key=${apiKey}`,
    { contents: [{ parts: [{ text: prompt }] }] },
    { timeout: Number(process.env.AI_PROVIDER_TIMEOUT_MS) || 30000 }
  );
  return response.data?.candidates?.[0]?.content?.parts?.map((part) => part.text).join("\n") || "";
}

async function callOpenRouter(prompt) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is required for openrouter-free.");
  const baseUrl = process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1";
  const model = process.env.OPENROUTER_MODEL || "mistralai/mistral-7b-instruct:free";
  const response = await axios.post(
    `${baseUrl.replace(/\/$/, "")}/chat/completions`,
    {
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      response_format: { type: "json_object" },
    },
    { headers: { Authorization: `Bearer ${apiKey}` }, timeout: Number(process.env.AI_PROVIDER_TIMEOUT_MS) || 30000 }
  );
  return response.data?.choices?.[0]?.message?.content || "";
}

async function callHuggingFaceText(prompt) {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) throw new Error("HUGGINGFACE_API_KEY is required for huggingface-text.");
  const model = process.env.HUGGINGFACE_TEXT_MODEL || "mistralai/Mistral-7B-Instruct-v0.2";
  const response = await axios.post(
    `https://api-inference.huggingface.co/models/${model}`,
    {
      inputs: prompt,
      parameters: {
        max_new_tokens: Number(process.env.HUGGINGFACE_TEXT_MAX_TOKENS || 900),
        temperature: 0.3,
        return_full_text: false,
      },
    },
    {
      headers: { Authorization: `Bearer ${apiKey}` },
      timeout: Number(process.env.AI_PROVIDER_TIMEOUT_MS) || 60000,
    }
  );
  if (Array.isArray(response.data)) return response.data[0]?.generated_text || "";
  return response.data?.generated_text || response.data?.text || JSON.stringify(response.data);
}

async function callOllama(prompt) {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL || "llama3.1";
  const response = await axios.post(
    `${baseUrl.replace(/\/$/, "")}/api/generate`,
    {
      model,
      prompt,
      stream: false,
      format: "json",
      options: { temperature: 0.3 },
    },
    { timeout: Number(process.env.AI_PROVIDER_TIMEOUT_MS) || 60000 }
  );
  return response.data?.response || "";
}

async function callPollinationsImage(prompt, outputDir, filename) {
  const encodedPrompt = encodeURIComponent(prompt);
  const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&nologo=true&seed=${Math.floor(Math.random() * 100000)}`;
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: Number(process.env.AI_PROVIDER_IMAGE_TIMEOUT_MS) || 60000,
  });
  await fs.mkdir(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, filename);
  await fs.writeFile(outputPath, Buffer.from(response.data));
  return outputPath;
}

function parseJsonObject(text = "") {
  try {
    return JSON.parse(text);
  } catch {
    const match = String(text).match(/\{[\s\S]*\}/);
    return match ? JSON.parse(match[0]) : {};
  }
}

async function callTogetherAi(prompt) {
  const apiKey = process.env.TOGETHER_API_KEY;
  if (!apiKey) throw new Error("TOGETHER_API_KEY is required for together-ai.");
  const baseUrl = process.env.TOGETHER_BASE_URL || "https://api.together.xyz/v1";
  const model = process.env.TOGETHER_MODEL || "meta-llama/Llama-3-8b-chat-hf";
  const response = await axios.post(
    `${baseUrl.replace(/\/$/, "")}/chat/completions`,
    {
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      response_format: { type: "json_object" },
    },
    { headers: { Authorization: `Bearer ${apiKey}` }, timeout: Number(process.env.AI_PROVIDER_TIMEOUT_MS) || 30000 }
  );
  return response.data?.choices?.[0]?.message?.content || "";
}

async function callPollinationsText(prompt) {
  const encodedPrompt = encodeURIComponent(prompt);
  const url = `https://text.pollinations.ai/${encodedPrompt}?json=true&seed=${Math.floor(Math.random() * 100000)}`;
  const response = await axios.get(url, {
    timeout: Number(process.env.AI_PROVIDER_TIMEOUT_MS) || 30000
  });
  // Pollinations might return a direct string or JSON depending on the prompt and query param
  if (typeof response.data === 'string') return response.data;
  return response.data?.choices?.[0]?.message?.content || response.data?.text || JSON.stringify(response.data);
}

async function generateTextAssets(options = {}) {
  const provider = options.provider || selectProviders(options.providers || {}).text;
  const prompt = buildPrompt(options);
  if (!liveCallsEnabled(options) || provider === "local-template") {
    const pkg = buildMvpNewsPackage(options);
    return { provider: "local-template", live: false, assets: pkg.assets };
  }
  const raw = provider === "groq-llama3" 
    ? await callGroq(prompt) 
    : provider === "gemini-flash" 
    ? await callGemini(prompt) 
    : provider === "openrouter-free"
    ? await callOpenRouter(prompt)
    : provider === "huggingface-text"
    ? await callHuggingFaceText(prompt)
    : provider === "ollama-local"
    ? await callOllama(prompt)
    : provider === "together-ai"
    ? await callTogetherAi(prompt)
    : provider === "pollinations-text"
    ? await callPollinationsText(prompt)
    : "";
  if (!raw) throw new Error(`Text provider ${provider} is not implemented for live generation.`);
  const parsed = parseJsonObject(raw);
  const fallback = buildMvpNewsPackage(options).assets;
  return {
    provider,
    live: true,
    assets: {
      ...fallback,
      script: parsed.script || fallback.script,
      caption: parsed.caption || fallback.caption,
      socialCaptions: Array.isArray(parsed.socialCaptions) ? parsed.socialCaptions.slice(0, 3) : fallback.socialCaptions,
    },
    raw,
  };
}

async function callHuggingFaceImage(prompt, outputDir, filename) {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) throw new Error("HUGGINGFACE_API_KEY is required for sdxl-huggingface.");
  const model = process.env.HUGGINGFACE_IMAGE_MODEL || "stabilityai/stable-diffusion-xl-base-1.0";
  const response = await axios.post(
    `https://api-inference.huggingface.co/models/${model}`,
    { inputs: prompt },
    {
      headers: { Authorization: `Bearer ${apiKey}` },
      responseType: "arraybuffer",
      timeout: Number(process.env.AI_PROVIDER_IMAGE_TIMEOUT_MS) || 90000,
    }
  );
  await fs.mkdir(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, filename);
  await fs.writeFile(outputPath, Buffer.from(response.data));
  return outputPath;
}

async function generateImageAssets(options = {}) {
  const provider = options.provider || selectProviders(options.providers || {}).image;
  const pkg = buildMvpNewsPackage(options);
  const prompts = pkg.assets.visualPrompts;
  if (!liveCallsEnabled(options) || provider === "local-prompt") {
    return { provider: "local-prompt", live: false, prompts };
  }
  const outputDir = path.resolve(options.outputDir || "./out");
  const filename = options.filename || `image-${Date.now()}.png`;

  if (provider === "sdxl-huggingface") {
    const thumbnailPath = await callHuggingFaceImage(options.headline || prompts.thumbnail, outputDir, filename);
    return { provider, live: true, prompts, assets: { thumbnailPath } };
  }
  if (provider === "pollinations") {
    const thumbnailPath = await callPollinationsImage(options.headline || prompts.thumbnail, outputDir, filename);
    return { provider, live: true, prompts, assets: { thumbnailPath } };
  }
  if (provider === "leonardo") {
    throw new Error("Leonardo live image generation requires account-specific endpoint setup; provider readiness is available for preflight.");
  }
  throw new Error(`Image provider ${provider} is not implemented.`);
}

async function buildProviderBackedNewsPackage(options = {}) {
  const pkg = buildMvpNewsPackage(options);
  const text = await generateTextAssets(options);
  const image = await generateImageAssets(options);
  pkg.assets = {
    ...pkg.assets,
    ...text.assets,
    visualPrompts: image.prompts || pkg.assets.visualPrompts,
    generatedImages: image.assets || undefined,
  };
  pkg.providerExecution = {
    liveCallsEnabled: liveCallsEnabled(options),
    text: { provider: text.provider, live: text.live },
    image: { provider: image.provider, live: image.live },
    preflight: providerPreflight(options.providers || {}),
  };
  return pkg;
}

module.exports = {
  buildProviderBackedNewsPackage,
  commandExists,
  generateImageAssets,
  generateTextAssets,
  liveCallsEnabled,
  providerCatalogReadiness,
  providerPreflight,
  providerReadiness,
};
