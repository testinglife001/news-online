#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const {
  buildMvpNewsPackage,
} = require("../services/aiNewsMvp.service");
const {
  buildProviderBackedNewsPackage,
} = require("../services/aiProviderAdapters.service");

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (!item.startsWith("--")) continue;
    const key = item.slice(2).replace(/-([a-z])/g, (_, char) => char.toUpperCase());
    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      args[key] = true;
    } else {
      args[key] = next;
      index += 1;
    }
  }
  return args;
}

function usage() {
  return [
    "Usage:",
    "  node server/scripts/generate-news.js --headline \"HEADLINE\" --source \"SOURCE_URL\" --output-dir ./out --lang \"bn,en\" --presenter \"Nira AI\"",
    "",
    "Optional provider overrides:",
    "  --text-provider local-template|groq-llama3|gemini-flash",
    "  --image-provider local-prompt|sdxl-huggingface|leonardo",
    "  --voice-provider placeholder|file|edge-tts|piper|elevenlabs",
    "  --avatar-provider faceless|sadtalker|heygen-trial|d-id-trial",
  ].join("\n");
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.headline) {
    console.log(usage());
    process.exit(args.help ? 0 : 1);
  }

  const outputDir = path.resolve(process.cwd(), args.outputDir || "./out");
  const payload = {
    headline: args.headline,
    source: args.source,
    presenter: args.presenter,
    lang: args.lang,
    workflow: args.workflow,
    outputDir,
    live: Boolean(args.useLiveProviders || args.live),
    providers: {
      text: args.textProvider || args.textApi,
      image: args.imageProvider || args.imageApi,
      voice: args.voiceProvider || args.ttsApi,
      avatar: args.avatarProvider || args.avatarApi,
      assembly: args.assemblyProvider,
    },
  };
  const pkg = payload.live ? await buildProviderBackedNewsPackage(payload) : buildMvpNewsPackage(payload);

  fs.mkdirSync(outputDir, { recursive: true });
  writeJson(path.join(outputDir, "manifest.json"), pkg);
  fs.writeFileSync(path.join(outputDir, "script.txt"), `${pkg.assets.script}\n`, "utf8");
  fs.writeFileSync(path.join(outputDir, "captions.srt"), `${pkg.assets.srt}\n`, "utf8");
  writeJson(path.join(outputDir, "prompts.json"), pkg.assets.visualPrompts);
  fs.writeFileSync(
    path.join(outputDir, "codex-cli-equivalent.txt"),
    [
      "codex-cli generate-news \\",
      `--headline "${pkg.headline}" \\`,
      `--source "${pkg.source}" \\`,
      `--output-dir "${outputDir}" \\`,
      `--lang "${pkg.lang.join(",")}" \\`,
      `--presenter "${pkg.presenter}" \\`,
      `--workflow "${pkg.workflow.join("->")}"`,
    ].join("\n"),
    "utf8"
  );

  console.log(`Generated AI news MVP package at ${outputDir}`);
  console.log(`Review state: ${pkg.reviewState}`);
  console.log(`Providers: ${Object.entries(pkg.providers).map(([key, value]) => `${key}=${value}`).join(", ")}`);
}

main().catch((error) => {
  console.error(`Failed to generate AI news package: ${error.message}`);
  process.exit(1);
});
