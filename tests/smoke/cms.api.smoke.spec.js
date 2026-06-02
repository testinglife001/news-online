const { test, expect, request } = require("@playwright/test");

const API_BASE_URL = process.env.API_BASE_URL || "http://127.0.0.1:5000/api";
const REQUIRE_API = process.env.REQUIRE_API === "1";

const unique = Date.now();
const admin = {
  name: `CMS Smoke Admin ${unique}`,
  email: `cms-smoke-${unique}@example.com`,
  password: "password123",
  role: "admin",
};

let apiAvailable = false;
let token = "";

test.beforeAll(async () => {
  const api = await request.newContext({ baseURL: API_BASE_URL });
  try {
    const status = await api.get(`${API_BASE_URL}/health`);
    apiAvailable = status.ok();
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
  if (login.ok()) {
    token = (await login.json()).token;
  } else if (REQUIRE_API) {
    const body = await login.text();
    await api.dispose();
    throw new Error(`REQUIRE_API=1 but admin login failed at ${API_BASE_URL}: ${login.status()} ${body}`);
  }
  await api.dispose();
});

test("CMS API smoke: public configs respond and protected preview requires auth", async ({ request }) => {
  test.skip(!apiAvailable, `API server unavailable at ${API_BASE_URL}`);

  const nav = await request.get(`${API_BASE_URL}/cms/navigation/public?location=header`);
  expect(nav.ok()).toBeTruthy();
  const navBody = await nav.json();
  expect(navBody).toHaveProperty("items");

  const home = await request.get(`${API_BASE_URL}/cms/home/public`);
  expect(home.ok()).toBeTruthy();
  const homeBody = await home.json();
  expect(homeBody).toHaveProperty("sections");

  const health = await request.get(`${API_BASE_URL}/health`);
  expect(health.ok()).toBeTruthy();
  const healthBody = await health.json();
  expect(healthBody).toHaveProperty("status", "ok");
  expect(healthBody).toHaveProperty("mongo");

  const unauthPreview = await request.get(`${API_BASE_URL}/cms/navigation/000000000000000000000001/preview`);
  expect(unauthPreview.status()).toBe(401);
});

test("CMS API smoke: invalid configs cannot publish", async ({ request }) => {
  test.skip(!apiAvailable || !token, `API server unavailable or admin login failed at ${API_BASE_URL}`);

  const headers = { Authorization: `Bearer ${token}` };

  const navDraft = await request.post(`${API_BASE_URL}/cms/navigation`, {
    headers,
    data: {
      name: `Invalid Nav ${unique}`,
      location: "header",
      items: [{ label: "Invalid Custom Link", type: "custom", url: "", visible: true }],
    },
  });
  expect(navDraft.ok()).toBeTruthy();
  const navDraftBody = await navDraft.json();

  const navPublish = await request.patch(`${API_BASE_URL}/cms/navigation/${navDraftBody._id}/publish`, {
    headers,
  });
  expect(navPublish.status()).toBe(400);

  const homeDraft = await request.post(`${API_BASE_URL}/cms/home`, {
    headers,
    data: {
      name: `Invalid Home ${unique}`,
      sections: [],
    },
  });
  expect(homeDraft.ok()).toBeTruthy();
  const homeDraftBody = await homeDraft.json();

  const homePublish = await request.patch(`${API_BASE_URL}/cms/home/${homeDraftBody._id}/publish`, {
    headers,
  });
  expect(homePublish.status()).toBe(400);
});

test("CMS API smoke: audit logs and restore endpoints work", async ({ request }) => {
  test.skip(!apiAvailable || !token, `API server unavailable or admin login failed at ${API_BASE_URL}`);

  const headers = { Authorization: `Bearer ${token}` };

  const navDraft = await request.post(`${API_BASE_URL}/cms/navigation`, {
    headers,
    data: {
      name: `Restore Nav ${unique}`,
      location: "header",
      items: [{ label: "Restore Link", type: "custom", url: "/restore-link", visible: true }],
    },
  });
  expect(navDraft.ok()).toBeTruthy();
  const navDraftBody = await navDraft.json();

  const navRestore = await request.post(`${API_BASE_URL}/cms/navigation/${navDraftBody._id}/restore`, { headers });
  expect(navRestore.ok()).toBeTruthy();
  const restoredNav = await navRestore.json();
  expect(restoredNav.status).toBe("draft");

  const homeDraft = await request.post(`${API_BASE_URL}/cms/home`, {
    headers,
    data: {
      name: `Restore Home ${unique}`,
      sections: [
        {
          title: "Restore Section",
          key: "restore-section",
          sectionType: "hero",
          layout: "hero-large",
          isActive: true,
        },
      ],
    },
  });
  expect(homeDraft.ok()).toBeTruthy();
  const homeDraftBody = await homeDraft.json();

  const homeRestore = await request.post(`${API_BASE_URL}/cms/home/${homeDraftBody._id}/restore`, { headers });
  expect(homeRestore.ok()).toBeTruthy();
  const restoredHome = await homeRestore.json();
  expect(restoredHome.status).toBe("draft");

  const logs = await request.get(`${API_BASE_URL}/cms/audit?type=navigation`, { headers });
  expect(logs.ok()).toBeTruthy();
  expect(Array.isArray(await logs.json())).toBeTruthy();
});

test("CMS API smoke: stale version saves are rejected", async ({ request }) => {
  test.skip(!apiAvailable || !token, `API server unavailable or admin login failed at ${API_BASE_URL}`);

  const headers = { Authorization: `Bearer ${token}` };
  const navDraft = await request.post(`${API_BASE_URL}/cms/navigation`, {
    headers,
    data: {
      name: `Conflict Nav ${unique}`,
      location: "header",
      items: [{ label: "Conflict Link", type: "custom", url: "/conflict", visible: true }],
    },
  });
  expect(navDraft.ok()).toBeTruthy();
  const draft = await navDraft.json();

  const firstSave = await request.put(`${API_BASE_URL}/cms/navigation/${draft._id}`, {
    headers,
    data: {
      name: `Conflict Nav Saved ${unique}`,
      location: "header",
      items: draft.items,
      expectedVersion: draft.version,
    },
  });
  expect(firstSave.ok()).toBeTruthy();

  const staleSave = await request.put(`${API_BASE_URL}/cms/navigation/${draft._id}`, {
    headers,
    data: {
      name: `Conflict Nav Stale ${unique}`,
      location: "header",
      items: draft.items,
      expectedVersion: draft.version,
    },
  });
  expect(staleSave.status()).toBe(409);
  const staleBody = await staleSave.json();
  expect(staleBody).toHaveProperty("code", "VERSION_CONFLICT");
});
