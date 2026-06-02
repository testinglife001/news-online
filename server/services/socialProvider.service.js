const axios = require("axios");
const { isVideoPost } = require("./socialPublishValidation.service");

function providerStatus() {
  return {
    facebook: {
      configured: Boolean(process.env.FACEBOOK_PAGE_ID && process.env.FACEBOOK_PAGE_ACCESS_TOKEN),
      requiredEnv: ["FACEBOOK_PAGE_ID", "FACEBOOK_PAGE_ACCESS_TOKEN"],
      mode: process.env.FACEBOOK_PUBLISH_MODE || "dry-run",
    },
    youtube: {
      configured: Boolean(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET && process.env.YOUTUBE_REFRESH_TOKEN),
      requiredEnv: ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN"],
      mode: process.env.YOUTUBE_PUBLISH_MODE || "dry-run",
    },
  };
}

function buildFacebookPayload(post = {}) {
  const pageId = process.env.FACEBOOK_PAGE_ID;
  const message = [post.caption, post.linkUrl].filter(Boolean).join("\n\n");
  if (isVideoPost(post) && post.mediaUrls?.length) {
    return {
      endpoint: `https://graph.facebook.com/v20.0/${pageId}/videos`,
      params: {
        file_url: post.mediaUrls[0],
        description: message,
        access_token: process.env.FACEBOOK_PAGE_ACCESS_TOKEN,
      },
    };
  }
  if (post.mediaUrls?.length) {
    return {
      endpoint: `https://graph.facebook.com/v20.0/${pageId}/photos`,
      params: {
        url: post.mediaUrls[0],
        caption: message,
        access_token: process.env.FACEBOOK_PAGE_ACCESS_TOKEN,
      },
    };
  }
  return {
    endpoint: `https://graph.facebook.com/v20.0/${pageId}/feed`,
    params: {
      message,
      link: post.linkUrl,
      access_token: process.env.FACEBOOK_PAGE_ACCESS_TOKEN,
    },
  };
}

async function publishToFacebook(post, options = {}) {
  const payload = buildFacebookPayload(post);
  if (options.dryRun || !providerStatus().facebook.configured) {
    return { dryRun: true, provider: "facebook", request: { ...payload, params: { ...payload.params, access_token: "[redacted]" } } };
  }
  const response = await axios.post(payload.endpoint, null, { params: payload.params, timeout: 30000 });
  return { provider: "facebook", platformPostId: response.data?.id, response: response.data };
}

function buildYouTubePayload(post = {}) {
  return {
    snippet: {
      title: post.title,
      description: post.caption,
      tags: post.hashtags?.map((tag) => tag.replace(/^#/, "")) || [],
      categoryId: process.env.YOUTUBE_CATEGORY_ID || "25",
    },
    status: {
      privacyStatus: process.env.YOUTUBE_PRIVACY_STATUS || "private",
      selfDeclaredMadeForKids: false,
    },
    mediaUrl: post.mediaUrls?.[0],
  };
}

async function publishToYouTube(post, options = {}) {
  const payload = buildYouTubePayload(post);
  if (options.dryRun || !providerStatus().youtube.configured) {
    return { dryRun: true, provider: "youtube", request: payload };
  }
  throw new Error("YouTube resumable upload is configured but not executed by this foundation service. Use a worker with OAuth token refresh and local video file access.");
}

async function publishSocialPost(post, options = {}) {
  if (post.provider === "facebook") return publishToFacebook(post, options);
  if (post.provider === "youtube") return publishToYouTube(post, options);
  throw new Error(`Unsupported social provider: ${post.provider}`);
}

module.exports = {
  buildFacebookPayload,
  buildYouTubePayload,
  providerStatus,
  publishSocialPost,
  publishToFacebook,
  publishToYouTube,
};
