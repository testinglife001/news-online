const { test, expect } = require("@playwright/test");

const toBase64Url = (value) =>
  Buffer.from(JSON.stringify(value))
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

const createAdminToken = () => {
  const header = toBase64Url({ alg: "HS256", typ: "JWT" });
  const payload = toBase64Url({
    id: "000000000000000000000001",
    role: "admin",
    exp: Math.floor(Date.now() / 1000) + 60 * 60,
  });
  return `${header}.${payload}.cms-smoke`;
};

const json = (data, status = 200) => ({
  status,
  contentType: "application/json",
  body: JSON.stringify(data),
});

const publishedNav = {
  _id: "nav-smoke",
  name: "Smoke Header Nav",
  location: "header",
  status: "draft",
  isActive: false,
  version: 2,
  updatedAt: new Date().toISOString(),
  publishedAt: null,
  items: [
    {
      _id: "nav-item-1",
      label: "Smoke Home",
      type: "custom",
      url: "/smoke-home",
      order: 0,
      visible: true,
      children: [],
    },
  ],
};

const publishedHome = {
  _id: "home-smoke",
  name: "Smoke Homepage",
  status: "draft",
  isActive: false,
  theme: "magazine",
  version: 3,
  updatedAt: new Date().toISOString(),
  publishedAt: null,
  sections: [
    {
      _id: "section-1",
      title: "Smoke Section",
      key: "smoke-section",
      sectionType: "manualReports",
      layout: "grid-3",
      order: 0,
      limit: 3,
      isActive: true,
      showImages: true,
      showSummary: true,
      showCategoryLabel: true,
      showPublishDate: true,
      items: [
        {
          refType: "Report",
          refId: {
            _id: "report-1",
            title: "Smoke Report Story",
            summary: "Smoke report summary",
            heroImage: { url: "https://example.com/smoke.jpg" },
            category: { name: "Smoke" },
            publishedAt: new Date().toISOString(),
          },
        },
      ],
    },
  ],
};

const installCmsMocks = async (page) => {
  await page.route("**/api/cms/audit?limit=10", (route) =>
    route.fulfill(json([
      {
        _id: "audit-nav-activity",
        configType: "navigation",
        configId: "nav-smoke",
        action: "nav_published",
        createdAt: new Date().toISOString(),
        actor: { name: "Smoke Admin" },
        after: { version: 2 },
      },
      {
        _id: "audit-home-activity",
        configType: "home",
        configId: "home-smoke",
        action: "home_published",
        createdAt: new Date().toISOString(),
        actor: { name: "Smoke Admin" },
        after: { version: 3 },
      },
    ]))
  );
  await page.route("**/api/cms/navigation/admin**", (route) => route.fulfill(json([publishedNav])));
  await page.route("**/api/cms/audit?type=navigation", (route) =>
    route.fulfill(json([{ _id: "audit-nav-1", configType: "navigation", configId: "nav-smoke", action: "published", createdAt: new Date().toISOString(), actor: { name: "Smoke Admin" }, after: { version: 2 } }]))
  );
  await page.route("**/api/cms/navigation/nav-smoke", async (route) => {
    if (route.request().method() === "PUT") return route.fulfill(json({ ...publishedNav, status: "draft" }));
    return route.fulfill(json(publishedNav));
  });
  await page.route("**/api/cms/navigation/nav-smoke/publish", (route) =>
    route.fulfill(json({ ...publishedNav, status: "published", isActive: true, publishedAt: new Date().toISOString() }))
  );
  await page.route("**/api/cms/navigation/nav-smoke/restore", (route) =>
    route.fulfill(json({ ...publishedNav, _id: "nav-restored", name: "Restored Nav", status: "draft", isActive: false }))
  );
  await page.route("**/api/cms/navigation/public**", (route) =>
    route.fulfill(json({ ...publishedNav, status: "published", isActive: true }))
  );

  await page.route("**/api/cms/home/admin**", (route) => route.fulfill(json([publishedHome])));
  await page.route("**/api/cms/audit?type=home", (route) =>
    route.fulfill(json([{ _id: "audit-home-1", configType: "home", configId: "home-smoke", action: "published", createdAt: new Date().toISOString(), actor: { name: "Smoke Admin" }, after: { version: 3 } }]))
  );
  await page.route("**/api/cms/home/home-smoke", async (route) => {
    if (route.request().method() === "PUT") return route.fulfill(json({ ...publishedHome, status: "draft" }));
    return route.fulfill(json(publishedHome));
  });
  await page.route("**/api/cms/home/home-smoke/publish", (route) =>
    route.fulfill(json({ ...publishedHome, status: "published", isActive: true, publishedAt: new Date().toISOString() }))
  );
  await page.route("**/api/cms/home/home-smoke/restore", (route) =>
    route.fulfill(json({ ...publishedHome, _id: "home-restored", name: "Restored Home", status: "draft", isActive: false }))
  );
  await page.route("**/api/cms/home/public", (route) =>
    route.fulfill(json({ ...publishedHome, status: "published", isActive: true }))
  );

  await page.route("**/api/categories/all", (route) =>
    route.fulfill(json([{ _id: "cat-1", name: "Smoke Category", slug: "smoke-category" }]))
  );
  await page.route("**/api/categories/public", (route) =>
    route.fulfill(json([{ _id: "cat-1", name: "Smoke Category", slug: "smoke-category" }]))
  );
  await page.route("**/api/subcategories/all", (route) =>
    route.fulfill(json([{ _id: "sub-1", name: "Smoke Sub", slug: "smoke-sub", category: "cat-1" }]))
  );
  await page.route("**/api/tags/all", (route) =>
    route.fulfill(json([{ _id: "tag-1", name: "Smoke Tag", slug: "smoke-tag" }]))
  );
  await page.route("**/api/reports", (route) =>
    route.fulfill(json([{ _id: "report-1", title: "Smoke Report Story", status: "published" }]))
  );
  await page.route("**/api/reports/approved", (route) =>
    route.fulfill(json([{ _id: "report-1", title: "Smoke Report Story", summary: "Smoke summary", status: "published", category: { name: "Smoke" } }]))
  );
  await page.route("**/api/news/preview/all", (route) =>
    route.fulfill(json({ news: [{ _id: "news-1", title: "Smoke News Story", status: "published" }] }))
  );
  await page.route("**/api/breaking", (route) => route.fulfill(json([])));
};

test.beforeEach(async ({ page }) => {
  await installCmsMocks(page);
  await page.goto("/");
  await page.evaluate((token) => {
    localStorage.setItem("newsToken", token);
    localStorage.setItem("cmsTourSeen.nav", "true");
    localStorage.setItem("cmsTourSeen.home", "true");
  }, createAdminToken());
});

test("CMS smoke: NavCMS validates, saves, publishes, and public nav updates", async ({ page }) => {
  await page.goto("/admin/navigation");
  await expect(page.getByRole("heading", { name: "Navigation CMS" })).toBeVisible();
  await expect(page.getByText("Recent CMS Activity")).toBeVisible();
  await expect(page.getByText("Smoke Admin").first()).toBeVisible();

  await page.getByRole("button", { name: "Add Item" }).click();
  await expect(page.getByRole("button", { name: /Publish/ })).toBeDisabled();

  await page.getByPlaceholder("Label").last().fill("Smoke Nav Link");
  await page.getByPlaceholder("/custom-url").last().fill("/smoke-nav-link");
  await expect(page.getByRole("button", { name: /^Publish/ })).toBeEnabled();

  await page.getByRole("button", { name: "Save Draft" }).click();
  await expect(page.getByText("Navigation draft saved.")).toHaveCount(2);

  await page.getByRole("button", { name: /^Publish/ }).click();
  await expect(page.getByRole("heading", { name: "Publish navigation?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirm Publish" })).toBeDisabled();
  await page.getByLabel("Validation passed").check();
  await page.getByLabel("No unsaved changes").check();
  await page.getByLabel("Full preview reviewed").check();
  await page.getByLabel("I understand this replaces the live navigation").check();
  await page.getByRole("button", { name: "Confirm Publish" }).click();
  await expect(page.getByText("Navigation published. Public navigation will use this config.")).toBeVisible();

  await page.goto("/");
  await expect(page.getByText("Smoke Home").first()).toBeVisible();
});

test("CMS smoke: HomeCMS validates, saves, publishes, and public section updates", async ({ page }) => {
  await page.goto("/admin/home/cms");
  await expect(page.getByRole("heading", { name: "Homepage CMS" })).toBeVisible();
  await expect(page.getByText("Recent CMS Activity")).toBeVisible();
  await expect(page.getByText("Smoke Admin").first()).toBeVisible();

  await page.getByRole("button", { name: "Add Section" }).click();
  await expect(page.getByRole("button", { name: /Publish/ })).toBeDisabled();

  await page.getByPlaceholder("Section title").last().fill("Smoke Published Section");
  await page.getByPlaceholder("section-key").last().fill("smoke-published-section");
  await page.locator("select").filter({ has: page.locator("option", { hasText: "Select category" }) }).last().selectOption("cat-1");
  await expect(page.getByRole("button", { name: /^Publish/ })).toBeEnabled();

  await page.getByRole("button", { name: "Save Draft" }).click();
  await expect(page.getByText("Homepage draft saved.")).toHaveCount(2);

  await page.getByRole("button", { name: /^Publish/ }).click();
  await expect(page.getByRole("heading", { name: "Publish homepage?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirm Publish" })).toBeDisabled();
  await page.getByLabel("Validation passed").check();
  await page.getByLabel("No unsaved changes").check();
  await page.getByLabel("Full preview reviewed").check();
  await page.getByLabel("I understand this replaces the live homepage").check();
  await page.getByRole("button", { name: "Confirm Publish" }).click();
  await expect(page.getByText("Homepage published. Public homepage will use this config.")).toBeVisible();

  await page.goto("/");
  await expect(page.getByText("Smoke Section").first()).toBeVisible();
  await expect(page.getByText("Smoke Report Story").first()).toBeVisible();
});

test("CMS preview smoke: unsaved NavCMS changes render in full preview", async ({ page }) => {
  await page.goto("/admin/navigation");
  await expect(page.getByRole("heading", { name: "Navigation CMS" })).toBeVisible();

  await page.getByPlaceholder("Label").first().fill("Unsaved Nav Label");
  await page.getByRole("link", { name: "Open Full Preview" }).click();

  await expect(page.getByText("Includes Unsaved Changes")).toBeVisible();
  await expect(page.getByText("Device Preview")).toBeVisible();
  await expect(page.getByText("Publish Readiness")).toBeVisible();
  await expect(page.getByText("Unsaved Nav Label").first()).toBeVisible();

  await page.getByRole("button", { name: "Mobile" }).click();
  await expect(page.getByTestId("cms-preview-frame")).toBeVisible();
});

test("CMS preview smoke: unsaved HomeCMS changes render in full preview", async ({ page }) => {
  await page.goto("/admin/home/cms");
  await expect(page.getByRole("heading", { name: "Homepage CMS" })).toBeVisible();

  await page.getByPlaceholder("Section title").first().fill("Unsaved Home Section");
  await page.getByRole("link", { name: "Open Full Preview" }).click();

  await expect(page.getByText("Includes Unsaved Changes")).toBeVisible();
  await expect(page.getByText("Device Preview")).toBeVisible();
  await expect(page.getByText("Publish Readiness")).toBeVisible();
  await expect(page.getByText("Unsaved Home Section").first()).toBeVisible();
  await expect(page.getByText("Smoke Report Story").first()).toBeVisible();
  await expect(page.getByText("Preview placeholders are shown")).toHaveCount(0);

  await page.getByRole("button", { name: "Tablet" }).click();
  await expect(page.getByTestId("cms-preview-frame")).toBeVisible();
});

test("CMS workflow smoke: version conflict shows recovery UI", async ({ page }) => {
  await page.route("**/api/cms/navigation/nav-smoke", async (route) => {
    if (route.request().method() === "PUT") {
      return route.fulfill(json({
        message: "VERSION_CONFLICT",
        code: "VERSION_CONFLICT",
        currentVersion: 3,
      }, 409));
    }
    return route.fulfill(json({ ...publishedNav, version: 3 }));
  });

  await page.goto("/admin/navigation");
  await expect(page.getByRole("heading", { name: "Navigation CMS" })).toBeVisible();

  await page.getByPlaceholder("Label").first().fill("Conflict Nav Label");
  await page.getByRole("button", { name: "Save Draft" }).click();

  await expect(page.getByText("Version conflict detected")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reload Latest" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open Unsaved Preview" })).toBeVisible();
  await expect(page.getByText("Nav items: Conflict Nav Label")).toBeVisible();
});
