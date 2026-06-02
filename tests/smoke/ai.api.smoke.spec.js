const { test, expect, request } = require("@playwright/test");

const API_BASE_URL = process.env.API_BASE_URL || "http://127.0.0.1:5000/api";
const REQUIRE_API = process.env.REQUIRE_API === "1";
const unique = Date.now();

const admin = {
  name: `AI Admin ${unique}`,
  email: `ai-admin-${unique}@example.com`,
  password: "password123",
  role: "admin",
};

let apiAvailable = false;
let token = "";

test.beforeAll(async () => {
  const api = await request.newContext({ baseURL: API_BASE_URL });
  try {
    const health = await api.get(`${API_BASE_URL}/health`);
    apiAvailable = health.ok();
  } catch (error) {
    apiAvailable = false;
    if (REQUIRE_API) {
      await api.dispose();
      throw new Error(`REQUIRE_API=1 but API is unavailable at ${API_BASE_URL}: ${error.message}`);
    }
  }
  if (!apiAvailable) {
    await api.dispose();
    return;
  }
  await api.post(`${API_BASE_URL}/register`, { data: admin }).catch(() => null);
  const login = await api.post(`${API_BASE_URL}/login`, {
    data: { email: admin.email, password: admin.password },
  });
  if (login.ok()) token = (await login.json()).token;
  await api.dispose();
});

test("AI API smoke: validation + history + stats auth", async ({ request }) => {
  test.skip(!apiAvailable || !token, "API unavailable or admin login failed");
  const headers = { Authorization: `Bearer ${token}` };

  const badSummarize = await request.post(`${API_BASE_URL}/ai/editor/summarize`, {
    headers,
    data: { text: "" },
  });
  expect(badSummarize.status()).toBe(400);

  const generate = await request.post(`${API_BASE_URL}/ai/editor/generate`, {
    headers,
    data: { prompt: "Create a short lead paragraph.", applyMode: "preview", contentType: "report", contentId: "smoke" },
  });
  expect(generate.ok()).toBeTruthy();
  const body = await generate.json();
  expect(body).toHaveProperty("result");
  expect(body).toHaveProperty("quota");

  const history = await request.get(`${API_BASE_URL}/ai/editor/history?contentType=report&contentId=smoke`, {
    headers,
  });
  expect(history.ok()).toBeTruthy();
  expect(Array.isArray(await history.json())).toBeTruthy();

  const stats = await request.get(`${API_BASE_URL}/ai/editor/stats`, { headers });
  expect(stats.ok()).toBeTruthy();
  const statsBody = await stats.json();
  expect(statsBody).toHaveProperty("taskCounts");
});

test("AI API smoke: block-level audit is queryable", async ({ request }) => {
  test.skip(!apiAvailable || !token, "API unavailable or admin login failed");
  const headers = { Authorization: `Bearer ${token}` };
  const blockId = `block-${unique}`;
  const contentId = `ai-content-${unique}`;

  const grammar = await request.post(`${API_BASE_URL}/ai/editor/grammar`, {
    headers,
    data: {
      text: "this needs grammar",
      contentType: "report",
      contentId,
      blockId,
      applyMode: "block:grammar",
    },
  });
  expect(grammar.ok()).toBeTruthy();

  const history = await request.get(`${API_BASE_URL}/ai/editor/history`, {
    headers,
    params: { contentType: "report", contentId, blockId },
  });
  expect(history.ok()).toBeTruthy();
  const logs = await history.json();
  expect(logs.some((item) => item.blockId === blockId && item.applyMode === "block:grammar")).toBeTruthy();
});
