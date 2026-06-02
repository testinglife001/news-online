const fs = require("fs/promises");
const path = require("path");
const {
  composeCaptionedSceneVideo,
  hasFfmpeg,
  muxVideoWithAudio,
} = require("./aiFfmpegComposer.service");
const { generateVoiceoverAudio } = require("./aiTtsProvider.service");
const { filePathToUploadUrl, uploadStaticRoot } = require("./renderAssetDelivery.service");
const { captionFor, normalizePlatforms, socialFormatFor } = require("./socialVideoQueue.service");
const { buildPostPublishPreflight } = require("./socialCredentialPreflight.service");
const { buildSocialPublishPreview } = require("./socialPublishValidation.service");
const { publishSocialPost } = require("./socialProvider.service");

function buildSyntheticProject(overrides = {}) {
  return {
    _id: "dry-run-project",
    title: "Phase 21 AI Social Dry Run",
    headline: "Phase 21 AI Social Dry Run",
    hook: "A local proof that the AI news render path can reach social dry-run publishing.",
    summary: "This synthetic package validates render output, media delivery, social drafts, preflight, and dry-run provider payloads.",
    caption: "Local dry-run validation for the AI news-to-social automation workflow.",
    hashtags: ["#News", "#Automation", "#DryRun"],
    voiceoverScript: "This is a local dry run of the AI news to social video workflow.",
    disclosure: "AI-assisted news brief. Editorial review required before publishing.",
    format: "youtube",
    aspectRatio: "16:9",
    targetDurationSeconds: 5,
    scenes: [
      {
        order: 1,
        title: "Workflow validation",
        narration: "The render, media, social draft, preflight, and dry-run publish steps are being validated locally.",
        lowerThird: "AI-assisted newsroom dry run",
        durationSeconds: 5,
      },
    ],
    ...overrides,
  };
}

function buildDrafts(project = {}, videoUrl = "", platforms = ["facebook", "youtube"]) {
  return normalizePlatforms(platforms).map((provider) => ({
    provider,
    format: socialFormatFor(provider, project),
    status: "draft",
    title: provider === "youtube" ? (project.headline || project.title).slice(0, 100) : project.headline || project.title,
    caption: captionFor(provider, project),
    hashtags: project.hashtags || [],
    linkUrl: "",
    mediaUrls: [videoUrl],
    approval: { status: "approved" },
    generatedBy: "phase-21-dry-run",
    metadata: {
      source: "Phase 21 End-to-End AI News-to-Social Dry-Run Workflow Test",
      studioProject: project._id,
    },
  }));
}

async function ensureOutputDir(name = "phase-21-e2e-ai-social") {
  const outputDir = path.join(uploadStaticRoot(), "rendered", name);
  await fs.rm(outputDir, { recursive: true, force: true });
  await fs.mkdir(outputDir, { recursive: true });
  return outputDir;
}

async function runAiSocialDryRunWorkflow(options = {}) {
  const originalEnv = {
    AI_TTS_PROVIDER: process.env.AI_TTS_PROVIDER,
    AI_TTS_FALLBACK_TO_PLACEHOLDER: process.env.AI_TTS_FALLBACK_TO_PLACEHOLDER,
    AI_RENDER_PUBLIC_BASE_URL: process.env.AI_RENDER_PUBLIC_BASE_URL,
    SOCIAL_PUBLISH_DRY_RUN: process.env.SOCIAL_PUBLISH_DRY_RUN,
    SOCIAL_REVIEW_REQUIRED: process.env.SOCIAL_REVIEW_REQUIRED,
  };

  try {
    process.env.AI_TTS_PROVIDER = options.ttsProvider || "placeholder";
    process.env.AI_TTS_FALLBACK_TO_PLACEHOLDER = "true";
    process.env.AI_RENDER_PUBLIC_BASE_URL = options.publicBaseUrl || process.env.AI_RENDER_PUBLIC_BASE_URL || "https://media.example.com";
    process.env.SOCIAL_PUBLISH_DRY_RUN = "true";
    process.env.SOCIAL_REVIEW_REQUIRED = "true";

    const project = buildSyntheticProject(options.project);
    const outputDir = options.outputDir || await ensureOutputDir(options.outputName);
    const outputs = [];

    if (!(await hasFfmpeg())) {
      return {
        skipped: true,
        reason: "FFmpeg is not available. Set FFMPEG_PATH or install ffmpeg.",
        project,
        outputs,
      };
    }

    const audio = await generateVoiceoverAudio(project, outputDir);
    outputs.push({ ...audio, url: filePathToUploadUrl(audio.path) });

    const captionedVideo = await composeCaptionedSceneVideo(project, outputDir);
    outputs.push({ ...captionedVideo, url: filePathToUploadUrl(captionedVideo.path) });

    const finalVideo = await muxVideoWithAudio(captionedVideo.path, audio.path, outputDir);
    const finalVideoUrl = filePathToUploadUrl(finalVideo.path);
    outputs.push({ ...finalVideo, url: finalVideoUrl });

    const drafts = buildDrafts(project, finalVideoUrl, options.platforms);
    const preflights = [];
    const publishDryRuns = [];
    const previews = [];
    for (const draft of drafts) {
      previews.push(buildSocialPublishPreview(draft, { dryRun: true }));
      preflights.push(await buildPostPublishPreflight(draft, { checkNetwork: false }));
      publishDryRuns.push(await publishSocialPost(draft, { dryRun: true }));
    }

    return {
      skipped: false,
      project,
      outputDir,
      outputs,
      finalVideoUrl,
      drafts,
      previews,
      preflights,
      publishDryRuns,
    };
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

module.exports = {
  buildDrafts,
  buildSyntheticProject,
  runAiSocialDryRunWorkflow,
};
