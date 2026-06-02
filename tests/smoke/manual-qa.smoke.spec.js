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
  return `${header}.${payload}.manual-qa`;
};

const json = (data, status = 200) => ({
  status,
  contentType: "application/json",
  body: JSON.stringify(data),
});

const navConfig = {
  _id: "nav-qa",
  name: "QA Header Nav",
  location: "header",
  status: "draft",
  isActive: false,
  version: 1,
  items: [
    { _id: "nav-item", label: "QA Home", type: "custom", url: "/", visible: true, order: 0, children: [] },
    { _id: "nav-category", label: "QA Category", type: "category", category: { _id: "cat-qa", name: "QA Category", slug: "qa" }, visible: true, order: 1, children: [] },
  ],
};

const homeConfig = {
  _id: "home-qa",
  name: "QA Home",
  status: "draft",
  isActive: false,
  version: 1,
  theme: "magazine",
  sections: [{
    _id: "section-qa",
    title: "QA Section",
    key: "qa-section",
    sectionType: "topStories",
    layout: "grid-3",
    order: 0,
    limit: 3,
    isActive: true,
  }],
};

const installQaMocks = async (page) => {
  const publicItems = [
    { _id: "report-qa", source: "Report", title: "QA Report", slug: "qa-report", summary: "QA summary", body: "<p>QA report body.</p>", status: "published", isTopStory: true, category: { _id: "cat-qa", name: "QA Category", slug: "qa" }, tags: [{ _id: "tag-qa", name: "QA Tag", slug: "qa-tag" }] },
    { _id: "news-qa", source: "News", title: "QA News", slug: "qa-news", summary: "QA news summary", body: "<p>QA news body.</p>", status: "published", category: { _id: "cat-qa", name: "QA Category", slug: "qa" }, tags: ["QA Tag"] },
  ];

  await page.route("**/api/reports/stats", (route) =>
    route.fulfill(json({
      views: 42,
      totalArticles: 7,
      topCategory: "QA",
      activeTags: 3,
      trending: [{ _id: "r1", title: "QA Trending", views: 10 }],
      topStories: [{ _id: "r2", title: "QA Top Story" }],
    }))
  );
  await page.route("**/api/cms/navigation/admin**", (route) => route.fulfill(json([navConfig])));
  await page.route("**/api/cms/navigation/public**", (route) => route.fulfill(json({ ...navConfig, status: "published", isActive: true })));
  await page.route("**/api/cms/home/admin**", (route) => route.fulfill(json([homeConfig])));
  await page.route("**/api/cms/home/public", (route) => route.fulfill(json({ ...homeConfig, status: "published", isActive: true })));
  await page.route("**/api/cms/audit?type=navigation", (route) => route.fulfill(json([])));
  await page.route("**/api/cms/audit?type=home", (route) => route.fulfill(json([])));
  await page.route("**/api/cms/audit?limit=10", (route) => route.fulfill(json([])));
  await page.route("**/api/categories/all", (route) => route.fulfill(json([{ _id: "cat-qa", name: "QA Category", slug: "qa" }])));
  await page.route("**/api/categories/public", (route) => route.fulfill(json([{ _id: "cat-qa", name: "QA Category", slug: "qa" }])));
  await page.route("**/api/subcategories/all", (route) => route.fulfill(json([{ _id: "sub-qa", name: "QA Sub", category: "cat-qa" }])));
  await page.route("**/api/tags/all", (route) => route.fulfill(json([{ _id: "tag-qa", name: "QA Tag" }])));
  await page.route("**/api/public/category/qa", (route) => route.fulfill(json({ type: "category", title: "QA Category", slug: "qa", items: publicItems })));
  await page.route("**/api/public/tag/qa-tag", (route) => route.fulfill(json({ type: "tag", title: "QA Tag", slug: "qa-tag", items: publicItems })));
  await page.route("**/api/public/search**", (route) => route.fulfill(json({ type: "search", title: "Search: QA", query: "QA", items: publicItems })));
  await page.route("**/api/reports", (route) => route.fulfill(json([{ _id: "report-qa", title: "QA Report", status: "published" }])));
  await page.route("**/api/reports/approved", (route) =>
    route.fulfill(json([{ _id: "report-qa", title: "QA Report", slug: "qa-report", summary: "QA summary", body: "<p>QA report body.</p>", status: "published", isTopStory: true, category: { _id: "cat-qa", name: "QA Category" } }]))
  );
  await page.route("**/api/reports/qa-report", (route) =>
    route.fulfill(json({ _id: "report-qa", title: "QA Report", slug: "qa-report", summary: "QA summary", body: "<p>QA report body.</p>", status: "published", category: { _id: "cat-qa", name: "QA Category" }, views: 12 }))
  );
  await page.route("**/api/news/public", (route) =>
    route.fulfill(json([{ _id: "news-qa", title: "QA News", slug: "qa-news", summary: "QA news summary", body: "<p>QA news body.</p>", status: "published", category: { _id: "cat-qa", name: "QA Category" } }]))
  );
  await page.route("**/api/news/public/qa-news", (route) =>
    route.fulfill(json({ _id: "news-qa", title: "QA News", slug: "qa-news", summary: "QA news summary", body: "<p>QA news body.</p>", status: "published", category: { _id: "cat-qa", name: "QA Category" }, views: 8 }))
  );
  await page.route("**/api/news/preview/all", (route) =>
    route.fulfill(json({ news: [{ _id: "news-qa", title: "QA News", summary: "QA news summary", status: "pending", category: { name: "QA Category" } }] }))
  );
  await page.route("**/api/breaking", (route) => route.fulfill(json([])));
  await page.route("**/api/upload", (route) => route.fulfill(json({ message: "Upload route reachable" }, 400)));
};

test.beforeEach(async ({ page }) => {
  await installQaMocks(page);
  await page.goto("/");
  await page.evaluate((token) => {
    localStorage.setItem("newsToken", token);
    localStorage.setItem("cmsTourSeen.nav", "true");
    localStorage.setItem("cmsTourSeen.home", "true");
  }, createAdminToken());
});

test("manual QA route pass: public, dashboard, CMS, report editor, and news editor load", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("QA Home").first()).toBeVisible();
  await expect(page.getByText("QA Section").first()).toBeVisible();

  await page.goto("/reports/qa-report");
  await expect(page.getByRole("heading", { name: "QA Report" })).toBeVisible();
  await expect(page.getByText("QA report body.")).toBeVisible();

  await page.goto("/news/qa-news");
  await expect(page.getByRole("heading", { name: "QA News" })).toBeVisible();
  await expect(page.getByText("QA news body.")).toBeVisible();

  await page.goto("/category/qa");
  await expect(page.getByRole("heading", { name: "QA Category" })).toBeVisible();
  await expect(page.getByText("QA Report").first()).toBeVisible();

  await page.goto("/tag/qa-tag");
  await expect(page.getByRole("heading", { name: "QA Tag" })).toBeVisible();
  await expect(page.getByText("QA News").first()).toBeVisible();

  await page.goto("/search?q=QA");
  await expect(page.getByRole("heading", { name: /Search results for "QA"/ })).toBeVisible();
  await expect(page.getByText("QA Report").first()).toBeVisible();

  await page.goto("/admin/dashboard");
  await expect(page.getByRole("heading", { name: "Multi-Role Management Hub" })).toBeVisible();
  await expect(page.getByText("Public Site Control Center")).toBeVisible();

  await page.goto("/admin/navigation");
  await expect(page.getByRole("heading", { name: "Navigation CMS" })).toBeVisible();
  await expect(page.getByText("Live Navigation Preview")).toBeVisible();

  await page.goto("/admin/home/cms");
  await expect(page.getByRole("heading", { name: "Homepage CMS" })).toBeVisible();
  await expect(page.getByText("Homepage Preview")).toBeVisible();

  await page.goto("/admin/reports/create");
  await expect(page.getByRole("heading", { name: "Enterprise Report Editor" }).first()).toBeVisible({ timeout: 45000 });
  await expect(page.getByRole("heading", { name: "Editor Health" })).toBeVisible();

  await page.goto("/admin/news");
  await expect(page.getByRole("heading", { name: "News Desk" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create News" })).toBeVisible();

  await page.goto("/admin/news/create");
  await expect(page.getByRole("heading", { name: "Enterprise News Editor" }).first()).toBeVisible({ timeout: 45000 });
  await expect(page.getByRole("button", { name: "Save News" })).toBeVisible();
});
