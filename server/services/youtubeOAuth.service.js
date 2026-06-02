const axios = require("axios");

const TOKEN_URL = "https://oauth2.googleapis.com/token";

function redacted(value = "") {
  return value ? `[set:${String(value).length}]` : "";
}

function youtubeOAuthStatus() {
  const env = {
    YOUTUBE_CLIENT_ID: redacted(process.env.YOUTUBE_CLIENT_ID),
    YOUTUBE_CLIENT_SECRET: redacted(process.env.YOUTUBE_CLIENT_SECRET),
    YOUTUBE_REFRESH_TOKEN: redacted(process.env.YOUTUBE_REFRESH_TOKEN),
  };
  return {
    configured: Boolean(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET && process.env.YOUTUBE_REFRESH_TOKEN),
    liveRefreshEnabled: process.env.YOUTUBE_OAUTH_LIVE_REFRESH === "true",
    tokenUrl: process.env.YOUTUBE_OAUTH_TOKEN_URL || TOKEN_URL,
    env,
  };
}

function buildYouTubeTokenRefreshRequest() {
  return {
    method: "POST",
    endpoint: process.env.YOUTUBE_OAUTH_TOKEN_URL || TOKEN_URL,
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: {
      client_id: process.env.YOUTUBE_CLIENT_ID || "",
      client_secret: process.env.YOUTUBE_CLIENT_SECRET || "",
      refresh_token: process.env.YOUTUBE_REFRESH_TOKEN || "",
      grant_type: "refresh_token",
    },
    redactedBody: {
      client_id: redacted(process.env.YOUTUBE_CLIENT_ID),
      client_secret: redacted(process.env.YOUTUBE_CLIENT_SECRET),
      refresh_token: redacted(process.env.YOUTUBE_REFRESH_TOKEN),
      grant_type: "refresh_token",
    },
  };
}

async function refreshYouTubeAccessToken(options = {}) {
  const dryRun = options.dryRun !== false || process.env.YOUTUBE_OAUTH_LIVE_REFRESH !== "true";
  const request = buildYouTubeTokenRefreshRequest();
  if (dryRun) {
    return {
      dryRun: true,
      accessToken: "youtube-oauth-dry-run-access-token",
      expiresIn: 3600,
      tokenType: "Bearer",
      request: {
        ...request,
        body: request.redactedBody,
      },
    };
  }
  const body = new URLSearchParams(request.body);
  const response = await axios.post(request.endpoint, body.toString(), {
    headers: request.headers,
    timeout: Number(process.env.YOUTUBE_OAUTH_TIMEOUT_MS || 30000),
  });
  return {
    dryRun: false,
    accessToken: response.data.access_token,
    expiresIn: response.data.expires_in,
    tokenType: response.data.token_type || "Bearer",
    scope: response.data.scope,
  };
}

async function getYouTubeUploadAccessToken(options = {}) {
  const result = await refreshYouTubeAccessToken(options);
  return {
    ...result,
    authorizationHeader: `${result.tokenType || "Bearer"} ${result.dryRun ? "[oauth-access-token]" : result.accessToken}`,
  };
}

module.exports = {
  buildYouTubeTokenRefreshRequest,
  getYouTubeUploadAccessToken,
  refreshYouTubeAccessToken,
  youtubeOAuthStatus,
};
