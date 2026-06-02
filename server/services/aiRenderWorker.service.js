const fs = require("fs/promises");
const path = require("path");
const slugify = require("slugify");
const AiNewsStudioProject = require("../models/AiNewsStudioProject");
const AiRenderJob = require("../models/AiRenderJob");
const {
  composeCaptionedSceneVideo,
  composeFfmpegVideo,
  buildFfmpegCommand: buildComposerFfmpegCommand,
  muxVideoWithAudio,
} = require("./aiFfmpegComposer.service");
const { generateVoiceoverAudio } = require("./aiTtsProvider.service");
const { filePathToUploadUrl } = require("./renderAssetDelivery.service");

const DEFAULT_RENDER_ROOT = path.join(__dirname, "..", "uploads", "rendered");

function escapeXml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function secondsToSrtTime(seconds = 0) {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const ms = totalMs % 1000;
  const totalSeconds = Math.floor(totalMs / 1000);
  const sec = totalSeconds % 60;
  const min = Math.floor(totalSeconds / 60) % 60;
  const hour = Math.floor(totalSeconds / 3600);
  return `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

function buildSrt(scenes = []) {
  let cursor = 0;
  return scenes
    .map((scene, index) => {
      const start = cursor;
      const end = cursor + Number(scene.durationSeconds || 6);
      cursor = end;
      return `${index + 1}\n${secondsToSrtTime(start)} --> ${secondsToSrtTime(end)}\n${scene.narration || scene.title || ""}\n`;
    })
    .join("\n");
}

function buildTranscript(project = {}) {
  return [
    project.headline,
    project.hook,
    project.voiceoverScript,
    project.disclosure,
  ].filter(Boolean).join("\n\n");
}

function buildThumbnailSvg(project = {}) {
  const width = project.aspectRatio === "16:9" ? 1280 : 1080;
  const height = project.aspectRatio === "16:9" ? 720 : 1920;
  const title = escapeXml(project.headline || project.title || "News Update");
  const subtitle = escapeXml(project.hook || project.summary || "");
  const presenter = escapeXml(project.influencerPlan?.personaName || project.presenter?.name || "AI News Presenter");
  const mode = escapeXml(project.presenterMode || "faceless");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="#f8fafc"/>
  <rect x="0" y="0" width="${width}" height="18" fill="#e11d48"/>
  <circle cx="${width - 150}" cy="150" r="72" fill="#0f172a"/>
  <rect x="${width - 220}" y="238" width="140" height="210" rx="64" fill="#0f172a"/>
  <rect x="56" y="${height - 210}" width="${width - 112}" height="138" fill="#0f172a" rx="12"/>
  <text x="76" y="${height - 150}" font-family="Georgia, serif" font-size="${project.aspectRatio === "16:9" ? 54 : 64}" font-weight="700" fill="#ffffff">${title.slice(0, 54)}</text>
  <text x="76" y="${height - 98}" font-family="Arial, sans-serif" font-size="${project.aspectRatio === "16:9" ? 24 : 34}" fill="#cbd5e1">${subtitle.slice(0, 84)}</text>
  <text x="56" y="82" font-family="Arial, sans-serif" font-size="28" font-weight="700" fill="#0f172a">${presenter} - ${mode} brief</text>
</svg>`;
}

function publicUrlFor(filePath, renderRoot = DEFAULT_RENDER_ROOT) {
  return filePathToUploadUrl(filePath);
}

async function writeOutput(filePath, content) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content);
  const stat = await fs.stat(filePath);
  return stat.size;
}

function buildRenderManifest(project = {}, job = {}) {
  const scenes = project.scenes || [];
  return {
    projectId: String(project._id),
    jobId: String(job._id),
    engine: job.engine,
    title: project.title,
    aspectRatio: project.aspectRatio,
    targetDurationSeconds: project.targetDurationSeconds,
    totalSceneSeconds: scenes.reduce((sum, scene) => sum + Number(scene.durationSeconds || 0), 0),
    disclosure: project.disclosure,
    presenterMode: project.presenterMode,
    influencerPlan: project.influencerPlan,
    scenes: scenes.map((scene) => ({
      order: scene.order,
      title: scene.title,
      narration: scene.narration,
      visualPrompt: scene.visualPrompt,
      durationSeconds: scene.durationSeconds,
    })),
  };
}

function buildFfmpegCommand(project = {}, outputDir = "") {
  const output = path.join(outputDir, "final-video.mp4");
  return buildComposerFfmpegCommand(project, output);
}

async function queueRenderJob(projectId, options = {}) {
  const project = await AiNewsStudioProject.findById(projectId);
  if (!project) throw new Error("AI news studio project not found");
  const job = await AiRenderJob.create({
    project: project._id,
    engine: options.engine || process.env.AI_RENDER_ENGINE || "local-artifact",
    runAt: options.runAt ? new Date(options.runAt) : new Date(),
    createdBy: options.userId,
  });
  project.status = "render_queued";
  await project.save();
  return job.populate("project");
}

async function runRenderJob(jobId) {
  const job = await AiRenderJob.findById(jobId).populate({ path: "project", populate: { path: "presenter" } });
  if (!job) throw new Error("Render job not found");
  const project = job.project;
  if (!project) throw new Error("Render job project not found");

  job.status = "running";
  job.lockedAt = new Date();
  job.attempts += 1;
  await job.save();

  try {
    const safeName = slugify(project.title || String(project._id), { lower: true, strict: true }).slice(0, 80);
    const outputDir = path.join(process.env.AI_RENDER_OUTPUT_DIR || DEFAULT_RENDER_ROOT, `${safeName}-${job._id}`);
    const manifest = buildRenderManifest(project, job);
    const files = [
      { kind: "manifest", name: "manifest.json", mimeType: "application/json", content: JSON.stringify(manifest, null, 2) },
      { kind: "storyboard", name: "storyboard.json", mimeType: "application/json", content: JSON.stringify(project.scenes || [], null, 2) },
      { kind: "transcript", name: "transcript.txt", mimeType: "text/plain", content: buildTranscript(project) },
      { kind: "captions", name: "captions.srt", mimeType: "text/plain", content: buildSrt(project.scenes || []) },
      { kind: "thumbnail", name: "thumbnail.svg", mimeType: "image/svg+xml", content: buildThumbnailSvg(project) },
    ];

    const outputs = [];
    for (const file of files) {
      const filePath = path.join(outputDir, file.name);
      const sizeBytes = await writeOutput(filePath, file.content);
      outputs.push({
        kind: file.kind,
        path: filePath,
        url: publicUrlFor(filePath),
        mimeType: file.mimeType,
        sizeBytes,
      });
    }

    if (job.engine === "ffmpeg" || process.env.AI_RENDER_COMPOSE_VIDEO === "true") {
      // 1. Generate Voiceover
      const audio = await generateVoiceoverAudio(project, outputDir);
      outputs.push({
        ...audio,
        url: publicUrlFor(audio.path),
      });

      // 2. Generate b-roll images if enabled
      if (process.env.AI_RENDER_GENERATE_IMAGES === "true") {
        console.log(`[AI_RENDER][runRenderJob] Generating b-roll images for ${project.scenes?.length || 0} scenes...`);
        const { generateImageAssets } = require("./aiProviderAdapters.service");
        for (const [index, scene] of (project.scenes || []).entries()) {
          if (scene.visualPrompt) {
            try {
              const imgResult = await generateImageAssets({
                outputDir: path.join(outputDir, "scenes"),
                headline: scene.visualPrompt, // Using visualPrompt as the prompt
                assets: { visualPrompts: { thumbnail: scene.visualPrompt } }
              });
              if (imgResult.assets?.thumbnailPath) {
                scene.imagePath = imgResult.assets.thumbnailPath;
                outputs.push({
                  kind: `scene-${index}-image`,
                  path: scene.imagePath,
                  url: publicUrlFor(scene.imagePath),
                  mimeType: "image/png"
                });
              }
            } catch (err) {
              console.error(`[AI_RENDER] Failed to generate image for scene ${index}: ${err.message}`);
            }
          }
        }
      }

      // 3. Compose Video
      let video = process.env.AI_RENDER_CAPTIONED_SCENES === "false"
        ? await composeFfmpegVideo(project, outputDir)
        : await composeCaptionedSceneVideo(project, outputDir);
      if (audio?.path && process.env.AI_RENDER_MUX_TTS_AUDIO !== "false") {
        video = await muxVideoWithAudio(video.path, audio.path, outputDir);
      }
      outputs.push({
        ...video,
        url: publicUrlFor(video.path),
      });
    }

    job.status = "succeeded";
    job.outputDir = outputDir;
    job.publicBaseUrl = publicUrlFor(outputDir);
    job.outputs = outputs;
    job.manifest = manifest;
    job.renderCommand = buildFfmpegCommand(project, outputDir);
    job.finishedAt = new Date();

    project.status = "rendered";
    project.output = {
      ...project.output,
      thumbnailUrl: outputs.find((output) => output.kind === "thumbnail")?.url,
      transcriptUrl: outputs.find((output) => output.kind === "transcript")?.url,
      videoUrl: outputs.find((output) => output.kind === "video")?.url,
      audioUrl: outputs.find((output) => output.kind === "audio")?.url,
    };

    await Promise.all([job.save(), project.save()]);
    return job;
  } catch (error) {
    job.status = "failed";
    job.errorMessage = error.message;
    job.finishedAt = new Date();
    if (project) {
      project.status = "failed";
      await project.save();
    }
    await job.save();
    throw error;
  }
}

module.exports = {
  buildFfmpegCommand,
  buildRenderManifest,
  buildSrt,
  buildThumbnailSvg,
  buildTranscript,
  queueRenderJob,
  runRenderJob,
};
