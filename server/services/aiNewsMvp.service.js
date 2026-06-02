const path = require("path");

const DEFAULT_DISCLOSURE = "Presented by Nira AI, a virtual news presenter.";

const FREE_PROVIDER_CATALOG = {
  text: [
    { id: "local-template", name: "Local template", models: ["rule-based newsroom script"], freeTier: true, creditCardUsuallyRequired: false, mode: "offline", notes: "Always available; safest fallback for verified news scripts." },
    { id: "pollinations-text", name: "Pollinations Text", models: ["open public text models"], freeTier: true, creditCardUsuallyRequired: false, mode: "public-api", notes: "No-key public endpoint; rate limits and availability may vary." },
    { id: "groq-llama3", name: "Groq Llama", models: ["llama", "mixtral", "gemma"], freeTier: true, creditCardUsuallyRequired: false, env: "GROQ_API_KEY", notes: "Good free-tier low-latency text generation when an API key is configured." },
    { id: "gemini-flash", name: "Google AI Studio Gemini Flash", models: ["gemini-flash"], freeTier: true, creditCardUsuallyRequired: false, env: "GEMINI_API_KEY", notes: "Free-tier availability depends on region/account policy." },
    { id: "huggingface-text", name: "Hugging Face Inference", models: ["mistral", "qwen", "llama-compatible community models"], freeTier: true, creditCardUsuallyRequired: false, env: "HUGGINGFACE_API_KEY", notes: "Works best with small/serverless-compatible models." },
    { id: "openrouter-free", name: "OpenRouter Free Models", models: ["mistral/free", "qwen/free variants"], freeTier: true, creditCardUsuallyRequired: false, env: "OPENROUTER_API_KEY", notes: "Choose a :free model in OPENROUTER_MODEL." },
    { id: "cloudflare-workers-ai", name: "Cloudflare Workers AI", models: ["llama", "mistral", "qwen"], freeTier: true, creditCardUsuallyRequired: false, env: "CLOUDFLARE_API_TOKEN", notes: "Requires Cloudflare account and account id." },
    { id: "ollama-local", name: "Ollama Local", models: ["llama", "qwen", "mistral", "gemma"], freeTier: true, creditCardUsuallyRequired: false, mode: "local-cli", notes: "No API billing; requires local model install." },
  ],
  image: [
    { id: "local-prompt", name: "Local image prompt only", models: ["prompt manifest"], freeTier: true, creditCardUsuallyRequired: false, mode: "offline", notes: "Generates rights-safe prompts without external calls." },
    { id: "pollinations", name: "Pollinations Image", models: ["public image endpoint"], freeTier: true, creditCardUsuallyRequired: false, mode: "public-api", notes: "No-key image endpoint; use for drafts and review." },
    { id: "sdxl-huggingface", name: "Stable Diffusion XL on Hugging Face", models: ["SDXL", "SD 1.5 community models"], freeTier: true, creditCardUsuallyRequired: false, env: "HUGGINGFACE_API_KEY", notes: "Free serverless inference can be rate-limited." },
    { id: "ai-horde", name: "AI Horde", models: ["Stable Diffusion community workers"], freeTier: true, creditCardUsuallyRequired: false, env: "AI_HORDE_API_KEY", notes: "Anonymous mode may work; API key improves queue priority." },
    { id: "cloudflare-workers-ai-image", name: "Cloudflare Workers AI Image", models: ["stable-diffusion-xl-base"], freeTier: true, creditCardUsuallyRequired: false, env: "CLOUDFLARE_API_TOKEN", notes: "Requires Cloudflare account and account id." },
    { id: "z-image-manual", name: "Z-Image Manual", models: ["Z-Image"], freeTier: true, creditCardUsuallyRequired: false, mode: "manual", notes: "No-login web tool; not wired as a server API." },
  ],
  voice: [
    { id: "placeholder", name: "FFmpeg placeholder audio", models: ["silent placeholder"], freeTier: true, creditCardUsuallyRequired: false, mode: "offline", notes: "Creates valid video timing before final voiceover." },
    { id: "file", name: "Approved local voiceover file", models: ["editor-approved audio"], freeTier: true, creditCardUsuallyRequired: false, mode: "offline", notes: "Use a human or preapproved AI voice file." },
    { id: "edge-tts", name: "edge-tts local CLI", models: ["Microsoft Edge neural voices"], freeTier: true, creditCardUsuallyRequired: false, mode: "local-cli", notes: "Requires local CLI install; no project API billing." },
    { id: "piper", name: "Piper local TTS", models: ["Piper ONNX voices"], freeTier: true, creditCardUsuallyRequired: false, mode: "local-cli", notes: "Best fully local voice option." },
    { id: "kokoro-local", name: "Kokoro Local", models: ["Kokoro TTS"], freeTier: true, creditCardUsuallyRequired: false, mode: "local-cli", notes: "Catalog entry; add a local adapter if installed." },
    { id: "coqui-local", name: "Coqui TTS Local", models: ["Coqui community voices"], freeTier: true, creditCardUsuallyRequired: false, mode: "local-cli", notes: "Catalog entry; use only licensed voices." },
    { id: "freetts-api", name: "FreeTTS API", models: ["public no-key TTS"], freeTier: true, creditCardUsuallyRequired: false, mode: "public-api", notes: "No-key public API availability can change." },
    { id: "elevenlabs", name: "ElevenLabs free tier", models: ["multilingual voices"], freeTier: true, creditCardUsuallyRequired: false, env: "ELEVENLABS_API_KEY", notes: "Free-tier policy can change; voice cloning requires extra review." },
  ],
  avatar: [
    { id: "faceless", name: "Faceless/abstract presenter", models: ["lower-thirds", "silhouette", "news cards"], freeTier: true, creditCardUsuallyRequired: false, mode: "offline", notes: "Default mode. No real-person likeness." },
    { id: "ai-influencer-faceless", name: "AI Influencer Faceless Persona", models: ["fictional avatar prompt", "brand persona"], freeTier: true, creditCardUsuallyRequired: false, mode: "offline", notes: "Generates a fictional presenter identity and scene direction." },
    { id: "remotion-template", name: "Remotion Presenter Template", models: ["template animation"], freeTier: true, creditCardUsuallyRequired: false, mode: "local-library", notes: "Catalog entry for future React video renderer integration." },
    { id: "sadtalker", name: "SadTalker open source", models: ["talking head"], freeTier: true, creditCardUsuallyRequired: false, mode: "local-cli", notes: "Use only fictional/owned avatar images." },
    { id: "wav2lip", name: "Wav2Lip Local", models: ["lip sync"], freeTier: true, creditCardUsuallyRequired: false, mode: "local-cli", notes: "Use only licensed or synthetic faces." },
  ],
  assembly: [
    { id: "ffmpeg", name: "FFmpeg", models: ["captioned scene composer"], freeTier: true, creditCardUsuallyRequired: false, mode: "local-cli", notes: "Implemented video generation path." },
    { id: "moviepy", name: "MoviePy", models: ["Python video assembly"], freeTier: true, creditCardUsuallyRequired: false, mode: "local-library", notes: "Catalog entry for Python renderer." },
    { id: "remotion", name: "Remotion", models: ["React video rendering"], freeTier: true, creditCardUsuallyRequired: false, mode: "local-library", notes: "Catalog entry; useful for branded newsroom templates." },
  ],
};

function cleanText(value = "") {
  return String(value).replace(/\s+/g, " ").trim();
}

function normalizeLang(value = "bn,en") {
  return String(value)
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function parseWorkflow(value = "fetch->script->tts->images->avatar->assemble->queue") {
  return String(value)
    .split("->")
    .map((item) => item.trim())
    .filter(Boolean);
}

function estimateCaptionDuration(script = "", targetSeconds = 60) {
  const words = cleanText(script).split(/\s+/).filter(Boolean).length;
  return Math.max(15, Math.min(targetSeconds, Math.ceil((words / 135) * 60)));
}

function buildSixtySecondScript({ headline, source, presenter = "Nira AI", lang = "bn,en", disclosure = DEFAULT_DISCLOSURE }) {
  const languages = normalizeLang(lang);
  const hasBangla = languages.includes("bn");
  const intro = hasBangla
    ? `Shironam: ${headline}.`
    : `Headline: ${headline}.`;
  const sourceLine = source
    ? `Source: ${source}.`
    : "Source details should be verified before publishing.";
  return [
    intro,
    "Here is the confirmed update in brief.",
    "The newsroom should verify the source, compare duplicate coverage, and remove any unconfirmed claims before approval.",
    "Keep the segment focused on what happened, why it matters, and what viewers should watch next.",
    sourceLine,
    `${presenter} will present this as a concise virtual news brief.`,
    disclosure,
  ].join("\n");
}

function buildSrt(script, targetSeconds = 60) {
  const lines = cleanText(script)
    .split(/(?<=[.!?])\s+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const duration = estimateCaptionDuration(script, targetSeconds);
  const slice = Math.max(3, Math.ceil(duration / Math.max(lines.length, 1)));
  return lines.map((line, index) => {
    const start = index * slice;
    const end = Math.min(duration, start + slice);
    return [
      String(index + 1),
      `${formatSrtTime(start)} --> ${formatSrtTime(Math.max(end, start + 2))}`,
      line,
    ].join("\n");
  }).join("\n\n");
}

function formatSrtTime(totalSeconds) {
  const seconds = Math.max(0, Number(totalSeconds) || 0);
  const hh = String(Math.floor(seconds / 3600)).padStart(2, "0");
  const mm = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
  const ss = String(Math.floor(seconds % 60)).padStart(2, "0");
  return `${hh}:${mm}:${ss},000`;
}

function buildVisualPrompts({ headline, presenter = "Nira AI", lang = "bn,en" }) {
  const languageLine = normalizeLang(lang).includes("bn") ? "Bengali and English headline-safe typography" : "English headline-safe typography";
  return {
    thumbnail: `16:9 modern factual news thumbnail for "${headline}", high contrast, ${languageLine}, clear empty space for headline text, no real politician likeness unless licensed.`,
    broll: [
      `Rights-safe editorial b-roll still for "${headline}", newsroom graphics, maps, documents, phones, and abstract public-interest visuals.`,
      `Neutral background visual for a 45-60 second news brief about "${headline}", no unlicensed faces, no misleading scene fabrication.`,
    ],
    avatar: `Fictional faceless virtual presenter named ${presenter}, modern neutral newsroom style, non-realistic identity, lip-sync compatible, clear AI disclosure.`,
  };
}

function buildScenePlan({ headline, script, targetSeconds = 60 }) {
  const duration = estimateCaptionDuration(script, targetSeconds);
  const middle = Math.max(20, duration - 8);
  return [
    { order: 1, title: "Intro card", durationSeconds: 3, narration: `Headline: ${headline}.` },
    { order: 2, title: "Presenter brief", durationSeconds: middle, narration: cleanText(script).slice(0, 700) },
    { order: 3, title: "Outro", durationSeconds: 5, narration: DEFAULT_DISCLOSURE },
  ];
}

function selectProviders(overrides = {}) {
  return {
    text: overrides.text || process.env.AI_NEWS_MVP_TEXT_PROVIDER || process.env.AI_NEWS_STUDIO_TEXT_PROVIDER || "local-template",
    image: overrides.image || process.env.AI_NEWS_MVP_IMAGE_PROVIDER || process.env.AI_NEWS_STUDIO_IMAGE_PROVIDER || "local-prompt",
    voice: overrides.voice || process.env.AI_NEWS_MVP_VOICE_PROVIDER || process.env.AI_TTS_PROVIDER || "placeholder",
    avatar: overrides.avatar || process.env.AI_NEWS_MVP_AVATAR_PROVIDER || "faceless",
    assembly: overrides.assembly || process.env.AI_NEWS_MVP_ASSEMBLY_PROVIDER || "ffmpeg",
  };
}

function buildMvpNewsPackage(options = {}) {
  const headline = cleanText(options.headline || "Untitled news update");
  const source = cleanText(options.source || "");
  const presenter = cleanText(options.presenter || "Nira AI");
  const lang = options.lang || "bn,en";
  const targetDurationSeconds = Number(options.duration || options.targetDurationSeconds || 60);
  const workflow = parseWorkflow(options.workflow);
  const disclosure = options.disclosure || DEFAULT_DISCLOSURE.replace("Nira AI", presenter);
  const script = buildSixtySecondScript({ headline, source, presenter, lang, disclosure });
  const outputDir = options.outputDir ? path.normalize(options.outputDir) : path.join(".", "out");

  return {
    version: 1,
    createdAt: new Date().toISOString(),
    headline,
    source,
    presenter,
    lang: normalizeLang(lang),
    disclosure,
    workflow,
    reviewState: "draft",
    safeguards: [
      "Verify source URL and compare duplicate coverage before publishing.",
      "Disclose AI-generated presenter in video and metadata.",
      "Avoid unlicensed real-person likeness and copyrighted footage.",
      "Keep social publishing in review-required dry-run mode until approved.",
    ],
    providers: selectProviders(options.providers || {}),
    providerCatalog: FREE_PROVIDER_CATALOG,
    assets: {
      script,
      caption: `${headline} | ${disclosure}`,
      socialCaptions: [
        `${headline}\n\n${disclosure}`,
        `What changed: ${headline}\nSource: ${source || "pending verification"}\n${disclosure}`,
        `${headline}\n#News #AINews #Brief`,
      ],
      srt: buildSrt(script, targetDurationSeconds),
      visualPrompts: buildVisualPrompts({ headline, presenter, lang }),
      scenes: buildScenePlan({ headline, script, targetSeconds: targetDurationSeconds }),
    },
    output: {
      directory: outputDir,
      files: {
        manifest: "manifest.json",
        script: "script.txt",
        captions: "captions.srt",
        prompts: "prompts.json",
      },
    },
    nextSteps: [
      "Generate or attach approved voiceover audio.",
      "Generate thumbnail and b-roll stills from prompts.",
      "Run FFmpeg/MoviePy assembly.",
      "Move generated draft through editorial review before scheduling.",
    ],
  };
}

module.exports = {
  DEFAULT_DISCLOSURE,
  FREE_PROVIDER_CATALOG,
  buildMvpNewsPackage,
  buildScenePlan,
  buildSixtySecondScript,
  buildSrt,
  buildVisualPrompts,
  parseWorkflow,
  selectProviders,
};
