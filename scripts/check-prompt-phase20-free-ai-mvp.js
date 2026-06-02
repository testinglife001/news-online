const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.join(__dirname, "..");
const {
  FREE_PROVIDER_CATALOG,
  buildMvpNewsPackage,
  buildSrt,
  parseWorkflow,
} = require(path.join(root, "server/services/aiNewsMvp.service.js"));

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertIncludes(relativePath, text, label = text) {
  const content = fs.readFileSync(path.join(root, relativePath), "utf8");
  assert(content.includes(text), `${relativePath} is missing ${label}`);
}

function assertScript(name) {
  const packageJson = require(path.join(root, "package.json"));
  assert(packageJson.scripts?.[name], `package.json is missing script: ${name}`);
}

function run() {
  assert(FREE_PROVIDER_CATALOG.text.some((item) => item.id === "groq-llama3"), "Provider catalog should include Groq Llama 3.");
  assert(FREE_PROVIDER_CATALOG.image.some((item) => item.id === "sdxl-huggingface"), "Provider catalog should include SDXL/Hugging Face.");
  assert(FREE_PROVIDER_CATALOG.voice.some((item) => item.id === "elevenlabs"), "Provider catalog should include ElevenLabs.");
  assert(FREE_PROVIDER_CATALOG.avatar.some((item) => item.id === "sadtalker"), "Provider catalog should include SadTalker.");
  assert(FREE_PROVIDER_CATALOG.assembly.some((item) => item.id === "ffmpeg"), "Provider catalog should include FFmpeg.");

  const workflow = parseWorkflow("fetch->script->tts->images->avatar->assemble->queue");
  assert(workflow.length === 7 && workflow[0] === "fetch" && workflow[6] === "queue", "Workflow parser should preserve MVP steps.");

  const pkg = buildMvpNewsPackage({
    headline: "Test headline",
    source: "https://example.com/source",
    presenter: "Nira AI",
    lang: "bn,en",
  });
  assert(pkg.assets.script.includes("Test headline"), "Generated package should include headline in script.");
  assert(pkg.assets.visualPrompts.thumbnail.includes("16:9"), "Thumbnail prompt should request 16:9 output.");
  assert(pkg.safeguards.some((item) => item.includes("Disclose")), "Safeguards should require AI disclosure.");
  assert(buildSrt(pkg.assets.script).includes("-->"), "SRT builder should produce timed captions.");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "news-mvp-"));
  execFileSync(process.execPath, [
    path.join(root, "server/scripts/generate-news.js"),
    "--headline",
    "CLI headline",
    "--source",
    "https://example.com/cli",
    "--output-dir",
    tmpDir,
    "--presenter",
    "Nira AI",
  ], { stdio: "pipe" });
  assert(fs.existsSync(path.join(tmpDir, "manifest.json")), "CLI should write manifest.json.");
  assert(fs.existsSync(path.join(tmpDir, "captions.srt")), "CLI should write captions.srt.");
  assertIncludes("server/.env.example", "AI_NEWS_MVP_TEXT_PROVIDER=local-template", "AI news MVP provider env");
  assertIncludes("README.md", "Prompt Phase 20", "Prompt Phase 20 documentation");
  assertScript("generate:news");
  assertScript("check:free-ai-mvp");

  console.log("Prompt Phase 20 free AI MVP checks passed.");
}

try {
  run();
} catch (error) {
  console.error("Prompt Phase 20 free AI MVP check failed:", error.message);
  process.exit(1);
}
