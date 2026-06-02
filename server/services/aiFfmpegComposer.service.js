const fs = require("fs/promises");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);

function getFfmpegPath() {
  return process.env.FFMPEG_PATH || "ffmpeg";
}

function videoSizeFor(project = {}) {
  return project.aspectRatio === "16:9" ? "1280x720" : "1080x1920";
}

function videoDimensionsFor(project = {}) {
  const [width, height] = videoSizeFor(project).split("x").map(Number);
  return { width, height };
}

function totalDuration(project = {}) {
  const scenes = project.scenes || [];
  const duration = scenes.reduce((sum, scene) => sum + Number(scene.durationSeconds || 0), 0);
  return Math.max(5, Math.ceil(duration || project.targetDurationSeconds || 60));
}

function cleanDrawText(value = "") {
  return String(value || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/:/g, " -")
    .replace(/[,;]/g, " ")
    .replace(/'/g, "")
    .replace(/\\/g, "/")
    .replace(/%/g, " percent")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

function sceneColor(index = 0) {
  const colors = ["0f172a", "111827", "1f2937", "172554", "3f1d2b", "064e3b"];
  return colors[index % colors.length];
}

async function hasFfmpeg() {
  try {
    await execFileAsync(getFfmpegPath(), ["-version"], { timeout: 10000 });
    return true;
  } catch {
    return false;
  }
}

function buildFfmpegArgs(project = {}, outputPath = "") {
  const size = videoSizeFor(project);
  const duration = totalDuration(project);
  return [
    "-y",
    "-f",
    "lavfi",
    "-i",
    `color=c=0f172a:s=${size}:d=${duration}`,
    "-f",
    "lavfi",
    "-i",
    "anullsrc=channel_layout=stereo:sample_rate=44100",
    "-shortest",
    "-c:v",
    "libx264",
    "-c:a",
    "aac",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    outputPath,
  ];
}

function buildFfmpegCommand(project = {}, outputPath = "") {
  return [getFfmpegPath(), ...buildFfmpegArgs(project, outputPath)].join(" ");
}

function buildSceneFilter(project = {}, scene = {}, index = 0) {
  const { height } = videoDimensionsFor(project);
  const titleSize = project.aspectRatio === "16:9" ? 42 : 54;
  const bodySize = project.aspectRatio === "16:9" ? 24 : 34;
  const title = cleanDrawText(scene.title || project.headline || project.title || "News Update");
  const narration = cleanDrawText(scene.narration || scene.lowerThird || "");
  const lowerThird = cleanDrawText(scene.lowerThird || project.disclosure || "AI-assisted news brief");
  const titleY = Math.round(height * 0.16);
  const bodyY = Math.round(height * 0.36);
  const lowerY = Math.round(height * 0.82);
  return [
    `drawtext=text='${title}':fontcolor=white:fontsize=${titleSize}:x=60:y=${titleY}:box=1:boxcolor=0x00000099:boxborderw=18`,
    `drawtext=text='${narration}':fontcolor=white:fontsize=${bodySize}:x=60:y=${bodyY}:box=1:boxcolor=0x00000066:boxborderw=16`,
    `drawtext=text='${lowerThird}':fontcolor=f8fafc:fontsize=${Math.max(20, bodySize - 6)}:x=60:y=${lowerY}:box=1:boxcolor=0xe11d4899:boxborderw=14`,
    `drawtext=text='SCENE ${index + 1}':fontcolor=cbd5e1:fontsize=22:x=60:y=48`,
  ].join(",");
}

function buildSceneClipArgs(project = {}, scene = {}, index = 0, outputPath = "") {
  const size = videoSizeFor(project);
  const duration = Math.max(2, Number(scene.durationSeconds || 6));
  const [w, h] = size.split('x').map(Number);
  
  const inputArgs = scene.imagePath 
    ? ["-loop", "1", "-t", String(duration), "-i", scene.imagePath]
    : ["-f", "lavfi", "-i", `color=c=${sceneColor(index)}:s=${size}:d=${duration}`];

  // Ken Burns Effect: Zoom in slightly and pan
  const zoomFilter = scene.imagePath
    ? `zoompan=z='min(zoom+0.0015,1.5)':d=${duration * 25}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${size}`
    : `null`;

  const filter = scene.imagePath
    ? `scale=-2:1080,${zoomFilter},crop=${w}:${h},${buildSceneFilter(project, scene, index)}`
    : buildSceneFilter(project, scene, index);

  return [
    "-y",
    ...inputArgs,
    "-f",
    "lavfi",
    "-i",
    `sine=frequency=${220 + index * 30}:duration=${duration}:sample_rate=44100`,
    "-vf",
    filter,
    "-t",
    String(duration),
    "-af",
    "volume=0.03",
    "-shortest",
    "-c:v",
    "libx264",
    "-c:a",
    "aac",
    "-pix_fmt",
    "yuv420p",
    outputPath,
  ];
}

async function composeVoiceoverAudio(project = {}, outputDir = "") {
  if (!(await hasFfmpeg())) {
    throw new Error("FFmpeg is not available. Set FFMPEG_PATH or install ffmpeg.");
  }
  await fs.mkdir(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, "voiceover-placeholder.wav");
  await execFileAsync(getFfmpegPath(), [
    "-y",
    "-f",
    "lavfi",
    "-i",
    `anullsrc=channel_layout=stereo:sample_rate=44100`,
    "-t",
    String(totalDuration(project)),
    outputPath,
  ], {
    timeout: Number(process.env.AI_RENDER_FFMPEG_TIMEOUT_MS || 120000),
    maxBuffer: 1024 * 1024 * 10,
  });
  const stat = await fs.stat(outputPath);
  return {
    kind: "audio",
    path: outputPath,
    mimeType: "audio/wav",
    sizeBytes: stat.size,
    command: `${getFfmpegPath()} -f lavfi -i anullsrc -t ${totalDuration(project)} ${outputPath}`,
  };
}

async function composeCaptionedSceneVideo(project = {}, outputDir = "") {
  if (!(await hasFfmpeg())) {
    throw new Error("FFmpeg is not available. Set FFMPEG_PATH or install ffmpeg.");
  }
  await fs.mkdir(outputDir, { recursive: true });
  const scenes = project.scenes?.length ? project.scenes : [{ title: project.title, narration: project.voiceoverScript, durationSeconds: totalDuration(project) }];
  const clipPaths = [];
  for (const [index, scene] of scenes.entries()) {
    const clipPath = path.join(outputDir, `scene-${String(index + 1).padStart(2, "0")}.mp4`);
    await execFileAsync(getFfmpegPath(), buildSceneClipArgs(project, scene, index, clipPath), {
      timeout: Number(process.env.AI_RENDER_FFMPEG_TIMEOUT_MS || 120000),
      maxBuffer: 1024 * 1024 * 10,
    });
    clipPaths.push(clipPath);
  }
  const concatPath = path.join(outputDir, "concat-list.txt");
  const concatBody = clipPaths.map((clipPath) => `file '${clipPath.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n");
  await fs.writeFile(concatPath, concatBody);
  const outputPath = path.join(outputDir, "captioned-scenes.mp4");
  await execFileAsync(getFfmpegPath(), [
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatPath,
    "-c",
    "copy",
    "-movflags",
    "+faststart",
    outputPath,
  ], {
    timeout: Number(process.env.AI_RENDER_FFMPEG_TIMEOUT_MS || 120000),
    maxBuffer: 1024 * 1024 * 10,
  });
  const stat = await fs.stat(outputPath);
  return {
    kind: "video",
    path: outputPath,
    mimeType: "video/mp4",
    sizeBytes: stat.size,
    command: `${getFfmpegPath()} scene clips + concat -> ${outputPath}`,
  };
}

async function muxVideoWithAudio(videoPath = "", audioPath = "", outputDir = "") {
  if (!(await hasFfmpeg())) {
    throw new Error("FFmpeg is not available. Set FFMPEG_PATH or install ffmpeg.");
  }
  if (!videoPath || !audioPath) {
    throw new Error("Both videoPath and audioPath are required to mux voiceover audio.");
  }
  await fs.mkdir(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, "captioned-scenes-with-voiceover.mp4");
  await execFileAsync(getFfmpegPath(), [
    "-y",
    "-i",
    videoPath,
    "-i",
    audioPath,
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-shortest",
    "-movflags",
    "+faststart",
    outputPath,
  ], {
    timeout: Number(process.env.AI_RENDER_FFMPEG_TIMEOUT_MS || 120000),
    maxBuffer: 1024 * 1024 * 10,
  });
  const stat = await fs.stat(outputPath);
  return {
    kind: "video",
    path: outputPath,
    mimeType: "video/mp4",
    sizeBytes: stat.size,
    command: `${getFfmpegPath()} -i ${videoPath} -i ${audioPath} -shortest ${outputPath}`,
    metadata: {
      sourceVideoPath: videoPath,
      sourceAudioPath: audioPath,
      audioMuxed: true,
    },
  };
}

async function composeFfmpegVideo(project = {}, outputDir = "") {
  if (!(await hasFfmpeg())) {
    throw new Error("FFmpeg is not available. Set FFMPEG_PATH or install ffmpeg.");
  }
  if (process.env.AI_RENDER_CAPTIONED_SCENES === "true") {
    return composeCaptionedSceneVideo(project, outputDir);
  }
  await fs.mkdir(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, "final-video.mp4");
  const args = buildFfmpegArgs(project, outputPath);
  await execFileAsync(getFfmpegPath(), args, {
    timeout: Number(process.env.AI_RENDER_FFMPEG_TIMEOUT_MS || 120000),
    maxBuffer: 1024 * 1024 * 10,
  });
  const stat = await fs.stat(outputPath);
  return {
    kind: "video",
    path: outputPath,
    mimeType: "video/mp4",
    sizeBytes: stat.size,
    command: buildFfmpegCommand(project, outputPath),
  };
}

module.exports = {
  buildFfmpegArgs,
  buildFfmpegCommand,
  buildSceneClipArgs,
  buildSceneFilter,
  composeCaptionedSceneVideo,
  composeFfmpegVideo,
  composeVoiceoverAudio,
  getFfmpegPath,
  hasFfmpeg,
  muxVideoWithAudio,
  totalDuration,
  videoDimensionsFor,
  videoSizeFor,
};
