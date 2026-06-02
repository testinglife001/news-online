const fs = require("fs/promises");
const path = require("path");
const { execFile, spawn } = require("child_process");
const { promisify } = require("util");
const axios = require("axios");
const { composeVoiceoverAudio } = require("./aiFfmpegComposer.service");

const execFileAsync = promisify(execFile);

function commandTimeoutMs() {
  return Number(process.env.AI_TTS_COMMAND_TIMEOUT_MS || process.env.AI_RENDER_FFMPEG_TIMEOUT_MS || 120000);
}

function selectedTtsProvider(project = {}) {
  return (
    process.env.AI_TTS_PROVIDER ||
    process.env.AI_NEWS_STUDIO_TTS_PROVIDER ||
    project.presenter?.voiceProvider ||
    "placeholder"
  ).toLowerCase();
}

function voiceoverText(project = {}) {
  const sceneText = (project.scenes || [])
    .map((scene) => scene.narration || scene.title)
    .filter(Boolean)
    .join("\n\n");
  return [
    project.voiceoverScript,
    sceneText,
    project.hook,
    project.summary,
    project.title,
  ].filter(Boolean)[0] || "News update";
}

function mimeTypeFor(filePath = "") {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".mp3") return "audio/mpeg";
  if (ext === ".m4a") return "audio/mp4";
  if (ext === ".ogg") return "audio/ogg";
  return "audio/wav";
}

async function statAudio(outputPath, provider, metadata = {}) {
  const stat = await fs.stat(outputPath);
  return {
    kind: "audio",
    path: outputPath,
    mimeType: mimeTypeFor(outputPath),
    sizeBytes: stat.size,
    provider,
    metadata,
  };
}

async function synthesizePlaceholder(project = {}, outputDir = "") {
  const output = await composeVoiceoverAudio(project, outputDir);
  return {
    ...output,
    provider: "placeholder",
    metadata: {
      source: "ffmpeg-anullsrc",
      replacedAudio: false,
    },
  };
}

async function synthesizeFromFile(outputDir = "") {
  const sourcePath = process.env.AI_TTS_SOURCE_FILE;
  if (!sourcePath) throw new Error("AI_TTS_SOURCE_FILE is required when AI_TTS_PROVIDER=file.");
  await fs.mkdir(outputDir, { recursive: true });
  const ext = path.extname(sourcePath) || ".wav";
  const outputPath = path.join(outputDir, `voiceover-file${ext}`);
  await fs.copyFile(sourcePath, outputPath);
  return statAudio(outputPath, "file", { sourcePath, replacedAudio: true });
}

async function synthesizeEdgeTts(project = {}, outputDir = "") {
  const command = process.env.EDGE_TTS_COMMAND || "edge-tts";
  const voice = process.env.EDGE_TTS_VOICE || project.presenter?.voiceId || "en-US-AriaNeural";
  const outputPath = path.join(outputDir, "voiceover-edge-tts.mp3");
  await fs.mkdir(outputDir, { recursive: true });
  const args = [
    "--voice",
    voice,
    "--text",
    voiceoverText(project),
    "--write-media",
    outputPath,
  ];
  await execFileAsync(command, args, {
    timeout: commandTimeoutMs(),
    maxBuffer: 1024 * 1024 * 10,
  });
  return statAudio(outputPath, "edge-tts", {
    command,
    voice,
    replacedAudio: true,
  });
}

function runCommandWithInput(command, args, input) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true });
    let stderr = "";
    const timeout = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`${command} timed out after ${commandTimeoutMs()}ms`));
    }, commandTimeoutMs());

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timeout);
      if (code === 0) return resolve();
      return reject(new Error(`${command} exited with code ${code}: ${stderr.trim()}`));
    });
    child.stdin.end(input);
  });
}

async function synthesizePiper(project = {}, outputDir = "") {
  const command = process.env.PIPER_COMMAND || "piper";
  const modelPath = process.env.PIPER_MODEL_PATH;
  if (!modelPath) throw new Error("PIPER_MODEL_PATH is required when AI_TTS_PROVIDER=piper.");
  await fs.mkdir(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, "voiceover-piper.wav");
  const args = ["--model", modelPath, "--output_file", outputPath];
  if (process.env.PIPER_CONFIG_PATH) args.push("--config", process.env.PIPER_CONFIG_PATH);
  await runCommandWithInput(command, args, voiceoverText(project));
  return statAudio(outputPath, "piper", {
    command,
    modelPath,
    replacedAudio: true,
  });
}

async function synthesizeElevenLabs(project = {}, outputDir = "") {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) throw new Error("ELEVENLABS_API_KEY is required when AI_TTS_PROVIDER=elevenlabs.");
  const voiceId = process.env.ELEVENLABS_VOICE_ID || project.presenter?.voiceId;
  if (!voiceId) throw new Error("ELEVENLABS_VOICE_ID or presenter.voiceId is required when AI_TTS_PROVIDER=elevenlabs.");
  const modelId = process.env.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2";
  const baseUrl = process.env.ELEVENLABS_BASE_URL || "https://api.elevenlabs.io/v1";
  await fs.mkdir(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, "voiceover-elevenlabs.mp3");
  const response = await axios.post(
    `${baseUrl.replace(/\/$/, "")}/text-to-speech/${voiceId}`,
    {
      text: voiceoverText(project),
      model_id: modelId,
      voice_settings: {
        stability: Number(process.env.ELEVENLABS_STABILITY) || 0.45,
        similarity_boost: Number(process.env.ELEVENLABS_SIMILARITY_BOOST) || 0.75,
      },
    },
    {
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      responseType: "arraybuffer",
      timeout: commandTimeoutMs(),
    }
  );
  await fs.writeFile(outputPath, Buffer.from(response.data));
  return statAudio(outputPath, "elevenlabs", {
    voiceId,
    modelId,
    replacedAudio: true,
  });
}

async function generateVoiceoverAudio(project = {}, outputDir = "") {
  const provider = selectedTtsProvider(project);
  console.log(`[AI_TTS][generateVoiceoverAudio] provider=${provider}`);
  try {
    if (provider === "edge-tts" || provider === "edge_tts") return synthesizeEdgeTts(project, outputDir);
    if (provider === "piper") return synthesizePiper(project, outputDir);
    if (provider === "elevenlabs") return synthesizeElevenLabs(project, outputDir);
    if (provider === "file" || provider === "local-file") return synthesizeFromFile(outputDir);
    return synthesizePlaceholder(project, outputDir);
  } catch (error) {
    if (process.env.AI_TTS_FALLBACK_TO_PLACEHOLDER === "false") throw error;
    console.log(`[AI_TTS][generateVoiceoverAudio] ${provider} failed, falling back to placeholder: ${error.message}`);
    const fallback = await synthesizePlaceholder(project, outputDir);
    return {
      ...fallback,
      metadata: {
        ...fallback.metadata,
        fallbackFrom: provider,
        fallbackError: error.message,
      },
    };
  }
}

function providerStatus() {
  const provider = selectedTtsProvider();
  return {
    provider,
    fallbackToPlaceholder: process.env.AI_TTS_FALLBACK_TO_PLACEHOLDER !== "false",
    edgeTtsConfigured: Boolean(process.env.EDGE_TTS_COMMAND || provider === "edge-tts"),
    piperConfigured: Boolean(process.env.PIPER_MODEL_PATH),
    fileConfigured: Boolean(process.env.AI_TTS_SOURCE_FILE),
    elevenLabsConfigured: Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_VOICE_ID),
  };
}

module.exports = {
  generateVoiceoverAudio,
  providerStatus,
  selectedTtsProvider,
  synthesizeElevenLabs,
  voiceoverText,
};
