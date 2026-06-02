const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const {
  buildProviderBackedNewsPackage,
  generateImageAssets,
  generateTextAssets,
  liveCallsEnabled,
  providerPreflight,
  providerReadiness,
} = require(path.join(root, "server/services/aiProviderAdapters.service.js"));
const { providerStatus } = require(path.join(root, "server/services/aiTtsProvider.service.js"));

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertIncludes(relativePath, text, label = text) {
  assert(read(relativePath).includes(text), `${relativePath} is missing ${label}`);
}

function assertScript(name) {
  const packageJson = require(path.join(root, "package.json"));
  assert(packageJson.scripts?.[name], `package.json is missing script: ${name}`);
}

async function run() {
  assert(liveCallsEnabled() === false, "Live provider calls should be disabled by default.");
  const readiness = providerPreflight({
    text: "local-template",
    image: "local-prompt",
    voice: "placeholder",
    avatar: "faceless",
    assembly: "ffmpeg",
  });
  assert(readiness.text.configured, "Local text provider should be configured.");
  assert(readiness.image.configured, "Local image prompt provider should be configured.");
  assert(readiness.voice.configured, "Placeholder voice provider should be configured.");
  assert(providerReadiness("text", "groq-llama3").env === "GROQ_API_KEY", "Groq readiness should require GROQ_API_KEY.");
  assert(providerReadiness("image", "sdxl-huggingface").env === "HUGGINGFACE_API_KEY", "HF readiness should require HUGGINGFACE_API_KEY.");
  assert(providerStatus().elevenLabsConfigured === Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_VOICE_ID), "TTS status should include ElevenLabs readiness.");

  const text = await generateTextAssets({
    headline: "Provider adapter headline",
    source: "https://example.com/source",
    presenter: "Nira AI",
    providers: { text: "groq-llama3" },
  });
  assert(text.live === false && text.provider === "local-template", "Text adapter should fall back to local when live calls are disabled.");

  const images = await generateImageAssets({
    headline: "Provider adapter headline",
    source: "https://example.com/source",
    providers: { image: "sdxl-huggingface" },
  });
  assert(images.live === false && images.prompts.thumbnail.includes("16:9"), "Image adapter should return prompts when live calls are disabled.");

  const pkg = await buildProviderBackedNewsPackage({
    headline: "Provider adapter headline",
    source: "https://example.com/source",
    providers: { text: "local-template", image: "local-prompt" },
  });
  assert(pkg.providerExecution.preflight.selected.text === "local-template", "Provider-backed package should include preflight data.");

  assertIncludes("server/scripts/generate-news.js", "useLiveProviders", "live provider CLI flag");
  assertIncludes("server/routes/aiNewsStudio.routes.js", 'router.get("/providers"', "provider preflight route");
  assertIncludes("server/services/aiTtsProvider.service.js", "synthesizeElevenLabs", "ElevenLabs TTS adapter");
  assertIncludes("server/.env.example", "AI_PROVIDER_LIVE_CALLS=false", "live provider env flag");
  assertIncludes("README.md", "Prompt Phase 22", "Phase 22 docs");
  assertScript("check:provider-adapters");

  console.log("Prompt Phase 22 provider adapter checks passed.");
}

run().catch((error) => {
  console.error("Prompt Phase 22 provider adapter check failed:", error.message);
  process.exit(1);
});
