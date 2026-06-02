const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);
const root = path.join(__dirname, "..");

const {
  composeCaptionedSceneVideo,
  getFfmpegPath,
  hasFfmpeg,
  muxVideoWithAudio,
} = require(path.join(root, "server/services/aiFfmpegComposer.service.js"));
const { generateVoiceoverAudio } = require(path.join(root, "server/services/aiTtsProvider.service.js"));
const AiRenderJob = require(path.join(root, "server/models/AiRenderJob.js"));

const originalEnv = {
  AI_TTS_PROVIDER: process.env.AI_TTS_PROVIDER,
  AI_TTS_SOURCE_FILE: process.env.AI_TTS_SOURCE_FILE,
  AI_TTS_FALLBACK_TO_PLACEHOLDER: process.env.AI_TTS_FALLBACK_TO_PLACEHOLDER,
  AI_RENDER_FFMPEG_TIMEOUT_MS: process.env.AI_RENDER_FFMPEG_TIMEOUT_MS,
};

function restoreEnv() {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

async function assertFileOutput(output, label) {
  if (!output?.path) throw new Error(`${label} did not return an output path`);
  const stat = await fs.stat(output.path);
  if (!stat.isFile() || stat.size <= 0) throw new Error(`${label} output is empty: ${output.path}`);
}

async function hasAudioStream(filePath) {
  const ffprobe = process.env.FFPROBE_PATH || "ffprobe";
  try {
    const { stdout } = await execFileAsync(ffprobe, [
      "-v",
      "error",
      "-select_streams",
      "a",
      "-show_entries",
      "stream=codec_type",
      "-of",
      "csv=p=0",
      filePath,
    ], { timeout: 15000 });
    return stdout.includes("audio");
  } catch {
    const { stderr } = await execFileAsync(getFfmpegPath(), ["-i", filePath], { timeout: 15000 }).catch((error) => ({
      stderr: error.stderr || "",
    }));
    return /Audio:/i.test(stderr);
  }
}

function assertRenderOutputSchema() {
  const paths = AiRenderJob.schema.path("outputs").schema.paths;
  for (const field of ["provider", "command", "metadata"]) {
    if (!paths[field]) throw new Error(`AiRenderJob outputs schema is missing ${field}`);
  }
}

async function run() {
  assertRenderOutputSchema();
  if (!(await hasFfmpeg())) {
    console.log("Prompt Phase 16 TTS runtime checks skipped: FFmpeg is not available.");
    return;
  }

  process.env.AI_RENDER_FFMPEG_TIMEOUT_MS = process.env.AI_RENDER_FFMPEG_TIMEOUT_MS || "120000";
  process.env.AI_TTS_FALLBACK_TO_PLACEHOLDER = "false";

  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "news-online-tts-runtime-"));
  const project = {
    title: "Phase 16 Runtime Smoke",
    headline: "Phase 16 Runtime Smoke",
    hook: "Validating text to speech replacement.",
    voiceoverScript: "This is a local runtime smoke test for the news render pipeline.",
    aspectRatio: "16:9",
    targetDurationSeconds: 5,
    scenes: [
      {
        order: 1,
        title: "Runtime validation",
        narration: "The captioned video should contain the selected voiceover audio stream.",
        durationSeconds: 5,
      },
    ],
  };

  try {
    const placeholderDir = path.join(tempRoot, "placeholder");
    process.env.AI_TTS_PROVIDER = "placeholder";
    const placeholderAudio = await generateVoiceoverAudio(project, placeholderDir);
    await assertFileOutput(placeholderAudio, "placeholder audio");
    if (placeholderAudio.provider !== "placeholder") throw new Error("placeholder provider metadata was not preserved");

    const fileDir = path.join(tempRoot, "file-provider");
    process.env.AI_TTS_PROVIDER = "file";
    process.env.AI_TTS_SOURCE_FILE = placeholderAudio.path;
    const fileAudio = await generateVoiceoverAudio(project, fileDir);
    await assertFileOutput(fileAudio, "file provider audio");
    if (fileAudio.provider !== "file") throw new Error("file provider metadata was not preserved");
    if (fileAudio.metadata?.replacedAudio !== true) throw new Error("file provider did not mark replacedAudio=true");

    const video = await composeCaptionedSceneVideo(project, fileDir);
    await assertFileOutput(video, "captioned scene video");
    const muxed = await muxVideoWithAudio(video.path, fileAudio.path, fileDir);
    await assertFileOutput(muxed, "muxed voiceover video");
    if (muxed.metadata?.audioMuxed !== true) throw new Error("muxed video did not mark audioMuxed=true");
    if (!(await hasAudioStream(muxed.path))) throw new Error("muxed video does not contain an audio stream");

    console.log("Prompt Phase 16 TTS runtime smoke checks passed.");
  } finally {
    restoreEnv();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
}

run().catch((error) => {
  restoreEnv();
  console.error("Prompt Phase 16 TTS runtime check failed:", error.message);
  process.exit(1);
});
