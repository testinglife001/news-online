const { test, expect, request } = require("@playwright/test");

const API_BASE_URL = process.env.API_BASE_URL || "http://127.0.0.1:5000/api";
const REQUIRE_API = process.env.REQUIRE_API === "1";
const unique = Date.now();

const admin = {
  name: `Workflow Admin ${unique}`,
  email: `workflow-admin-${unique}@example.com`,
  password: "password123",
  role: "admin",
};

const author = {
  name: `Workflow Author ${unique}`,
  email: `workflow-author-${unique}@example.com`,
  password: "password123",
  role: "author",
};

let apiAvailable = false;
let adminToken = "";
let authorToken = "";

const authHeaders = (token) => ({ Authorization: `Bearer ${token}` });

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
  await api.post(`${API_BASE_URL}/register`, { data: author }).catch(() => null);

  const adminLogin = await api.post(`${API_BASE_URL}/login`, {
    data: { email: admin.email, password: admin.password },
  });
  if (adminLogin.ok()) {
    adminToken = (await adminLogin.json()).token;
  }

  const authorLogin = await api.post(`${API_BASE_URL}/login`, {
    data: { email: author.email, password: author.password },
  });
  if (authorLogin.ok()) {
    authorToken = (await authorLogin.json()).token;
  }

  if (REQUIRE_API && (!adminToken || !authorToken)) {
    await api.dispose();
    throw new Error(`REQUIRE_API=1 but login failed for admin or author at ${API_BASE_URL}`);
  }

  await api.dispose();
});

test("workflow API: author cannot force publish transitions", async ({ request }) => {
  test.skip(!apiAvailable || !authorToken, "API unavailable or author login failed");

  const reportCreate = await request.post(`${API_BASE_URL}/reports`, {
    headers: authHeaders(authorToken),
    data: {
      title: `Author report ${unique}`,
      body: "<p>author draft</p>",
      status: "published",
    },
  });
  expect(reportCreate.status()).toBe(403);

  const newsCreate = await request.post(`${API_BASE_URL}/news`, {
    headers: authHeaders(authorToken),
    data: {
      title: `Author news ${unique}`,
      body: "<p>author news body</p>",
      status: "published",
    },
  });
  expect(newsCreate.status()).toBe(403);
});

test("workflow API: duplicate slugs are made unique and version notes persist", async ({ request }) => {
  test.skip(!apiAvailable || !adminToken, "API unavailable or admin login failed");

  const sharedSlug = `phase-six-slug-${unique}`;
  const first = await request.post(`${API_BASE_URL}/reports`, {
    headers: authHeaders(adminToken),
    data: {
      title: `Slug report A ${unique}`,
      slug: sharedSlug,
      body: "<p>slug body a</p>",
      status: "draft",
      versionNote: "Initial phase six slug report",
    },
  });
  expect(first.ok()).toBeTruthy();
  const firstReport = await first.json();
  expect(firstReport.slug).toBe(sharedSlug);

  const second = await request.post(`${API_BASE_URL}/reports`, {
    headers: authHeaders(adminToken),
    data: {
      title: `Slug report B ${unique}`,
      slug: sharedSlug,
      body: "<p>slug body b</p>",
      status: "draft",
    },
  });
  expect(second.ok()).toBeTruthy();
  const secondReport = await second.json();
  expect(secondReport.slug).not.toBe(sharedSlug);
  expect(secondReport.slug).toMatch(new RegExp(`^${sharedSlug}-\\d+$`));

  const update = await request.put(`${API_BASE_URL}/reports/${firstReport._id}`, {
    headers: authHeaders(adminToken),
    data: {
      title: firstReport.title,
      body: "<p>updated with version note</p>",
      status: "draft",
      versionNote: "Phase six version note",
    },
  });
  expect(update.ok()).toBeTruthy();

  const versions = await request.get(`${API_BASE_URL}/reports/${firstReport._id}/versions`, {
    headers: authHeaders(adminToken),
  });
  expect(versions.ok()).toBeTruthy();
  const history = await versions.json();
  expect(history.some((item) => item.note === "Phase six version note" && item.source === "manual")).toBeTruthy();
});

test("workflow API: scheduled status requires publishDate", async ({ request }) => {
  test.skip(!apiAvailable || !adminToken || !authorToken, "API unavailable or login failed");

  const reportCreate = await request.post(`${API_BASE_URL}/reports`, {
    headers: authHeaders(authorToken),
    data: {
      title: `Schedule report ${unique}`,
      body: "<p>scheduled report body</p>",
      status: "draft",
    },
  });
  expect(reportCreate.ok()).toBeTruthy();
  const report = await reportCreate.json();

  const reportScheduleWithoutDate = await request.patch(`${API_BASE_URL}/reports/${report._id}/status`, {
    headers: authHeaders(adminToken),
    data: { status: "scheduled" },
  });
  expect(reportScheduleWithoutDate.status()).toBe(400);

  const newsCreate = await request.post(`${API_BASE_URL}/news`, {
    headers: authHeaders(authorToken),
    data: {
      title: `Schedule news ${unique}`,
      body: "<p>scheduled news body</p>",
      status: "draft",
    },
  });
  expect(newsCreate.ok()).toBeTruthy();
  const news = await newsCreate.json();

  const newsScheduleWithoutDate = await request.patch(`${API_BASE_URL}/news/${news._id}/status`, {
    headers: authHeaders(adminToken),
    data: { status: "scheduled" },
  });
  expect(newsScheduleWithoutDate.status()).toBe(400);
});

test("workflow API: scheduler auto-publishes due report and news", async ({ request }) => {
  test.skip(!apiAvailable || !adminToken || !authorToken, "API unavailable or login failed");

  const reportCreate = await request.post(`${API_BASE_URL}/reports`, {
    headers: authHeaders(authorToken),
    data: {
      title: `Auto publish report ${unique}`,
      body: "<p>auto publish report body</p>",
      status: "draft",
    },
  });
  expect(reportCreate.ok()).toBeTruthy();
  const report = await reportCreate.json();

  const newsCreate = await request.post(`${API_BASE_URL}/news`, {
    headers: authHeaders(authorToken),
    data: {
      title: `Auto publish news ${unique}`,
      body: "<p>auto publish news body</p>",
      status: "draft",
    },
  });
  expect(newsCreate.ok()).toBeTruthy();
  const news = await newsCreate.json();

  const pastDate = new Date(Date.now() - 60_000).toISOString();

  const reportScheduled = await request.patch(`${API_BASE_URL}/reports/${report._id}/status`, {
    headers: authHeaders(adminToken),
    data: { status: "scheduled", publishDate: pastDate },
  });
  expect(reportScheduled.ok()).toBeTruthy();

  const newsScheduled = await request.patch(`${API_BASE_URL}/news/${news._id}/status`, {
    headers: authHeaders(adminToken),
    data: { status: "scheduled", publishDate: pastDate },
  });
  expect(newsScheduled.ok()).toBeTruthy();

  const runScheduler = await request.post(`${API_BASE_URL}/system/scheduler/run`, {
    headers: authHeaders(adminToken),
  });
  expect(runScheduler.ok()).toBeTruthy();
  const runBody = await runScheduler.json();
  expect(runBody).toHaveProperty("ok", true);

  const reportAfter = await request.get(`${API_BASE_URL}/reports/preview/${report._id}`, {
    headers: authHeaders(authorToken),
  });
  expect(reportAfter.ok()).toBeTruthy();
  const reportPayload = await reportAfter.json();
  expect(reportPayload.report.status).toBe("published");
  expect(Boolean(reportPayload.report.publishedAt)).toBeTruthy();

  const newsAfter = await request.get(`${API_BASE_URL}/news/${news._id}`, {
    headers: authHeaders(authorToken),
  });
  expect(newsAfter.ok()).toBeTruthy();
  const newsPayload = await newsAfter.json();
  expect(newsPayload.news.status).toBe("published");
  expect(Boolean(newsPayload.news.publishedAt)).toBeTruthy();
});

test("workflow API: operational monitoring aggregates editor events", async ({ request }) => {
  test.skip(!apiAvailable || !adminToken, "API unavailable or admin login failed");

  const operations = await request.get(`${API_BASE_URL}/system/operations`, {
    headers: authHeaders(adminToken),
  });
  expect(operations.ok()).toBeTruthy();
  const body = await operations.json();
  expect(body).toHaveProperty("window", "7d");
  expect(body.counts).toHaveProperty("slugCollisions");
  expect(body.counts).toHaveProperty("workflowFailures");
  expect(body.counts.slugCollisions).toBeGreaterThan(0);
  expect(body.counts.workflowFailures).toBeGreaterThan(0);
  expect(Array.isArray(body.recent)).toBeTruthy();
});
