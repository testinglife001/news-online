const VIDEO_FORMATS = new Set(["video", "short", "reel"]);

function isVideoPost(post = {}) {
  return VIDEO_FORMATS.has(post.format);
}

function normalizedMediaUrls(post = {}) {
  return (post.mediaUrls || []).map(String).filter(Boolean);
}

function isReachableMediaUrl(url = "", { dryRun = true } = {}) {
  if (/^https?:\/\//i.test(url)) return true;
  return dryRun && /^\/uploads\//i.test(url);
}

function approvalRequired() {
  return process.env.SOCIAL_REVIEW_REQUIRED !== "false";
}

function validateSocialPostForProvider(post = {}, options = {}) {
  const dryRun = options.dryRun !== false;
  const errors = [];
  const warnings = [];
  const mediaUrls = normalizedMediaUrls(post);

  if (!["facebook", "youtube"].includes(post.provider)) {
    errors.push("Unsupported social provider.");
  }
  if (!post.title && post.provider === "youtube") {
    errors.push("YouTube posts require a title.");
  }
  if (post.provider === "youtube" && String(post.title || "").length > 100) {
    errors.push("YouTube title must be 100 characters or fewer.");
  }
  if (!post.caption && post.provider === "facebook") {
    errors.push("Facebook posts require a caption or message.");
  }
  if (isVideoPost(post) && !mediaUrls.length) {
    errors.push("Video, short, and reel posts require at least one media URL.");
  }
  for (const url of mediaUrls) {
    if (!isReachableMediaUrl(url, { dryRun })) {
      errors.push(`Media URL must be public HTTP(S) before live publishing: ${url}`);
    }
  }
  if (post.provider === "youtube" && isVideoPost(post) && !mediaUrls[0]) {
    errors.push("YouTube video publishing requires a video media URL.");
  }
  if (approvalRequired() && post.approval?.status !== "approved") {
    const message = "Social post requires editorial approval before live publishing.";
    if (dryRun) warnings.push(message);
    else errors.push(message);
  }
  if (!dryRun && process.env.SOCIAL_PUBLISH_DRY_RUN === "true") {
    errors.push("Live publishing is disabled while SOCIAL_PUBLISH_DRY_RUN=true.");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    dryRun,
    provider: post.provider,
    format: post.format,
    mediaCount: mediaUrls.length,
    requiresApproval: approvalRequired(),
  };
}

function assertSocialPostPublishReady(post = {}, options = {}) {
  const validation = validateSocialPostForProvider(post, options);
  if (!validation.valid) {
    throw new Error(validation.errors.join(" "));
  }
  return validation;
}

function buildSocialPublishPreview(post = {}, options = {}) {
  const dryRun = options.dryRun !== false;
  const validation = validateSocialPostForProvider(post, { dryRun });
  return {
    dryRun,
    validation,
    provider: post.provider,
    format: post.format,
    title: post.title,
    caption: post.caption,
    hashtags: post.hashtags || [],
    mediaUrls: normalizedMediaUrls(post),
    linkUrl: post.linkUrl || "",
    approval: post.approval || {},
  };
}

module.exports = {
  assertSocialPostPublishReady,
  buildSocialPublishPreview,
  isVideoPost,
  validateSocialPostForProvider,
};
