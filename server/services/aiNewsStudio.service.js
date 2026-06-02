const slugify = require("slugify");
const { Content } = require("../models/content.model");
const News = require("../models/News");
const Report = require("../models/Report");
const AiPresenterProfile = require("../models/AiPresenterProfile");
const AiNewsStudioProject = require("../models/AiNewsStudioProject");
const { buildCaption, buildHashtags, buildImagePrompt } = require("./socialContent.service");

const modelMap = { Content, News, Report, Article: Content };

function cleanText(value = "") {
  return String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function splitSentences(value = "") {
  return cleanText(value)
    .split(/(?<=[.!?])\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function defaultPresenterPayload(name = "AI News Presenter") {
  return {
    name,
    slug: slugify(name, { lower: true, strict: true }),
    presenterType: "faceless",
    contentNiche: "news",
    targetAudience: "general public",
    persona: "calm faceless newsroom presenter",
    disclosure: "This segment uses an AI-generated presenter and editorial review.",
    language: "en",
    visualStyle: "modern newsroom, clean lower thirds, factual tone",
    avatarPrompt: "Create a fictional, non-realistic AI news presenter avatar for an editorial newsroom. Do not imitate any real person.",
    platformPersona: {
      tone: "calm, factual, concise",
      wardrobePrompt: "minimal newsroom silhouette, no identifiable real person likeness",
      studioPrompt: "modern virtual newsroom with maps, headline cards, and source panels",
      postingStyle: "short factual explainers with clear source attribution",
    },
    brandColors: ["#0f172a", "#f8fafc", "#e11d48"],
    status: "active",
  };
}

function defaultInfluencerPresenterPayload(name = "Nira AI News Presenter") {
  return {
    ...defaultPresenterPayload(name),
    presenterType: "ai-influencer",
    contentNiche: "daily news explainers",
    targetAudience: "mobile-first news viewers",
    persona: "fictional faceless AI influencer news presenter",
    visualStyle: "vertical social video, energetic but factual, clean captions, bold source cards",
    avatarProvider: "ai-influencer-faceless",
    avatarPrompt: "Fictional faceless AI influencer news presenter, abstract silhouette, no real-person likeness, newsroom lighting, friendly but authoritative.",
    platformPersona: {
      tone: "clear, direct, social-first, factual",
      catchphrase: "Here is the verified brief.",
      wardrobePrompt: "faceless modern presenter silhouette with neutral blazer shape and brand color accents",
      studioPrompt: "vertical mobile newsroom set with headline wall, source strip, and animated lower thirds",
      postingStyle: "short verified explainers, source-first captions, no speculation",
    },
    disclosure: "This video uses a fictional AI news presenter and editorial review.",
  };
}

async function ensureDefaultPresenter(userId) {
  const payload = defaultPresenterPayload();
  return AiPresenterProfile.findOneAndUpdate(
    { slug: payload.slug },
    { $setOnInsert: { ...payload, createdBy: userId } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

async function ensureDefaultInfluencerPresenter(userId) {
  const payload = defaultInfluencerPresenterPayload();
  return AiPresenterProfile.findOneAndUpdate(
    { slug: payload.slug },
    { $setOnInsert: { ...payload, createdBy: userId } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

async function loadContent(contentId, contentModel = "Content") {
  const Model = modelMap[contentModel] || Content;
  const item = await Model.findById(contentId);
  if (!item) throw new Error("Content not found for AI news studio");
  return item;
}

function buildHook(content = {}) {
  const title = content.seoTitle || content.seo_title || content.title || "News update";
  const location = [content.city, content.country].filter(Boolean).join(", ");
  return location ? `${title} from ${location}` : title;
}

function buildVoiceoverScript(content = {}, presenter = {}, options = {}) {
  const title = content.title || "News update";
  const body = cleanText(content.summary || content.excerpt || content.content || content.contentHtml || content.body || "");
  const disclosure = presenter.disclosure || defaultPresenterPayload().disclosure;
  const sourceLine = content.sourceUrl || content.canonicalUrl || content.source
    ? `Source: ${content.sourceUrl || content.canonicalUrl || content.source}.`
    : "Source attribution should be confirmed before publishing.";
  const intro = presenter.presenterType === "ai-influencer"
    ? `${presenter.platformPersona?.catchphrase || "Here is the verified brief"} ${title}.`
    : `Here is the latest: ${title}.`;
  return [
    intro,
    body || "The newsroom is reviewing the key facts and updates around this story.",
    "We will keep this brief focused on confirmed information and useful context.",
    sourceLine,
    options.callToAction || "",
    disclosure,
  ].filter(Boolean).join("\n");
}

function buildInfluencerPlan(content = {}, presenter = {}, format = "short") {
  const palette = presenter.brandColors?.length ? presenter.brandColors : ["#0f172a", "#f8fafc", "#e11d48"];
  return {
    personaName: presenter.name || "AI News Presenter",
    niche: presenter.contentNiche || "news",
    audience: presenter.targetAudience || "general public",
    tone: presenter.platformPersona?.tone || presenter.persona || "calm and factual",
    avatarPrompt: presenter.avatarPrompt || defaultPresenterPayload().avatarPrompt,
    studioPrompt: presenter.platformPersona?.studioPrompt || "clean virtual newsroom with source cards",
    visualIdentity: {
      palette,
      aspectRatio: format === "youtube" ? "16:9" : "9:16",
      lowerThirdTemplate: presenter.lowerThirdTemplate || "standard",
      captionStyle: "large burned-in captions, high contrast, mobile-safe",
    },
    complianceNotes: [
      "Fictional AI persona only; do not imitate a real person.",
      "Keep AI presenter disclosure visible in video and metadata.",
      "Require editorial approval before live publishing.",
      "Use verified source attribution and avoid unconfirmed claims.",
    ],
  };
}

function buildScenes(content = {}, presenter = {}, format = "short") {
  const title = content.title || "News update";
  const sentences = splitSentences(content.summary || content.excerpt || content.content || content.contentHtml || "").slice(0, 5);
  const studioPrompt = presenter.platformPersona?.studioPrompt || presenter.visualStyle || "newsroom";
  const avatarPrompt = presenter.avatarPrompt || "faceless AI news presenter silhouette";
  const baseScenes = [
    {
      title: "Opening headline",
      narration: `${presenter.platformPersona?.catchphrase || "Here is what you need to know"}: ${title}.`,
      visualPrompt: `${studioPrompt} opening title card for: ${title}. Include a fictional faceless presenter silhouette, not a real likeness.`,
      lowerThird: title,
      durationSeconds: format === "youtube" ? 10 : 6,
    },
    {
      title: "AI presenter intro",
      narration: `I am ${presenter.name || "your AI news presenter"}, bringing this verified brief with editorial review.`,
      visualPrompt: `${avatarPrompt}. Subtle motion-ready newsroom frame, source panel visible, AI disclosure safe area.`,
      brollPrompt: "Faceless presenter frame with headline screen and source badge.",
      lowerThird: presenter.disclosure || "AI-generated presenter",
      durationSeconds: format === "youtube" ? 8 : 5,
    },
    ...sentences.map((sentence, index) => ({
      title: `Key point ${index + 1}`,
      narration: sentence,
      visualPrompt: `Editorial b-roll image for: ${sentence}. Rights-safe, no real person likeness, no misleading scene fabrication.`,
      brollPrompt: `News b-roll scene ${index + 1}: ${sentence}`,
      lowerThird: content.category || "News update",
      durationSeconds: format === "youtube" ? 12 : 8,
    })),
    {
      title: "Close",
      narration: presenter.disclosure || defaultPresenterPayload().disclosure,
      visualPrompt: "Clean newsroom closing card with disclosure line and publisher branding.",
      lowerThird: "AI-assisted news brief",
      durationSeconds: 5,
    },
  ];
  return baseScenes.map((scene, index) => ({ order: index + 1, ...scene }));
}

function buildRenderPlan(project = {}) {
  return {
    engine: "ffmpeg-or-remotion-worker",
    aspectRatio: project.aspectRatio || "9:16",
    outputs: ["thumbnail", "voiceover-script", "caption", "storyboard-json"],
    requires: ["editorial-approval", "rights-safe-assets", "ai-disclosure"],
    scenes: (project.scenes || []).map((scene) => ({
      order: scene.order,
      durationSeconds: scene.durationSeconds,
      narration: scene.narration,
      visualPrompt: scene.visualPrompt,
    })),
  };
}

async function generateStudioProject({ contentId, contentModel = "Content", presenterId, format = "short", presenterMode = "faceless", userId }) {
  const content = await loadContent(contentId, contentModel);
  const presenter = presenterId
    ? await AiPresenterProfile.findById(presenterId)
    : presenterMode === "ai-influencer" || presenterMode === "news-presenter"
    ? await ensureDefaultInfluencerPresenter(userId)
    : await ensureDefaultPresenter(userId);
  if (!presenter) throw new Error("Presenter profile not found");
  const mode = presenterMode || presenter.presenterType || "faceless";
  const influencerPlan = buildInfluencerPlan(content, presenter, format);
  const project = await AiNewsStudioProject.create({
    title: `${content.title || "News"} - ${format}`,
    contentRef: content._id,
    contentModel,
    presenter: presenter._id,
    presenterMode: mode,
    format,
    status: "generated",
    headline: content.seoTitle || content.seo_title || content.title,
    summary: cleanText(content.summary || content.excerpt || content.content || content.contentHtml || "").slice(0, 500),
    hook: buildHook(content),
    caption: buildCaption(content, format === "youtube" ? "youtube" : "facebook"),
    hashtags: buildHashtags(content),
    voiceoverScript: buildVoiceoverScript(content, presenter),
    imagePrompt: buildImagePrompt(content),
    thumbnailPrompt: `${buildImagePrompt(content)} Add bold headline-safe composition, fictional faceless presenter identity, and empty space for title overlay.`,
    scenes: buildScenes(content, presenter, format),
    aspectRatio: format === "youtube" ? "16:9" : "9:16",
    targetDurationSeconds: format === "youtube" ? 180 : 60,
    disclosure: presenter.disclosure,
    influencerPlan,
    createdBy: userId,
  });
  project.renderPlan = buildRenderPlan(project);
  await project.save();
  return project.populate("presenter");
}

async function queueRender(projectId, userId) {
  const project = await AiNewsStudioProject.findById(projectId).populate("presenter");
  if (!project) throw new Error("AI news studio project not found");
  project.status = "render_queued";
  project.renderPlan = buildRenderPlan(project);
  project.review = {
    ...project.review,
    status: project.review?.status || "pending",
  };
  project.createdBy = project.createdBy || userId;
  await project.save();
  return project;
}

module.exports = {
  buildHook,
  buildInfluencerPlan,
  buildRenderPlan,
  buildScenes,
  buildVoiceoverScript,
  defaultInfluencerPresenterPayload,
  defaultPresenterPayload,
  ensureDefaultInfluencerPresenter,
  ensureDefaultPresenter,
  generateStudioProject,
  queueRender,
};
