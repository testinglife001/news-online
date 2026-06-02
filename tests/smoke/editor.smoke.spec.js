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
    role: "admin",
    exp: Math.floor(Date.now() / 1000) + 60 * 60,
  });
  return `${header}.${payload}.smoke`;
};

test("report editor smoke: health panel, mode switch, blocks, preview", async ({ page }) => {
  const token = createAdminToken();
  await page.goto("/");
  await page.evaluate((authToken) => {
    localStorage.setItem("newsToken", authToken);
  }, token);
  await page.goto("/admin/reports/create");
  await page.waitForLoadState("domcontentloaded");

  if (await page.getByRole("heading", { name: "Login" }).isVisible().catch(() => false)) {
    throw new Error("Auth bootstrap failed: redirected to Login page.");
  }

  await expect(page.getByRole("heading", { name: "Enterprise Report Editor" }).first()).toBeVisible({ timeout: 45000 });
  await expect(page.getByRole("heading", { name: "Editor Health" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "SEO Assistant" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Publishing Readiness" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Collaboration + Review Comments" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Media Asset Manager" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "AI Writing + Grammar + SEO Assist" })).toBeVisible();
  await expect(page.getByText("Preview not reviewed").first()).toBeVisible();
  await expect(page.getByText("No conflicts").first()).toBeVisible();

  const socketRow = page.locator(".editor-health-row").filter({ hasText: "Socket" });
  const uploadRow = page.locator(".editor-health-row").filter({ hasText: "Upload Endpoint" });
  const modeRow = page.locator(".editor-health-row").filter({ hasText: "Active Mode" });

  await expect(socketRow.locator("strong")).toBeVisible();
  await expect(uploadRow.locator("strong")).toBeVisible();
  await expect(modeRow.locator("strong")).toContainText(/jodit|editorjs/i);
  await expect(page.getByText(/Autosave:/).first()).toBeVisible();

  await page.getByRole("button", { name: "Recheck Upload Health" }).click();
  await expect(uploadRow.locator("strong")).not.toContainText("checking");

  await page.getByRole("button", { name: "EditorJS" }).click();
  await expect(modeRow.locator("strong")).toContainText(/editorjs/i);

  await page.getByRole("button", { name: "Jodit" }).click();
  await expect(modeRow.locator("strong")).toContainText(/jodit/i);

  await page.getByRole("button", { name: "+ Add Inline Image" }).first().click();
  await page.locator("input[placeholder='Image URL']").first().fill("https://example.com/editor-image.jpg");
  await expect(page.getByText(/image\(s\) need alt text/i)).toBeVisible();
  await page.locator("input[placeholder='Alt text']").first().fill("Smoke editor image alt text");
  await page.locator("input[placeholder='Source URL']").first().fill("https://example.com/source");
  await expect(page.getByText("Social/OG image candidate")).toBeVisible();

  await expect(page.getByText("Insert Blocks")).toBeVisible();
  await expect(page.getByText("Block Templates")).toBeVisible();
  await page.getByRole("button", { name: "+ Paragraph" }).click();
  await page.getByRole("button", { name: "+ Quote" }).click();
  await page.getByRole("button", { name: "Editorial Checklist" }).click();
  await expect(page.locator("strong", { hasText: /^PARAGRAPH$/ }).first()).toBeVisible();
  await expect(page.locator("strong", { hasText: /^QUOTE$/ }).first()).toBeVisible();
  await expect(page.locator("strong", { hasText: /^CHECKLIST$/ }).first()).toBeVisible();
  await expect(page.getByText("Block AI Actions").first()).toBeVisible();

  const commentInput = page.locator("input[placeholder='Add comment']").first();
  await commentInput.fill("Needs source check");
  await commentInput.press("Enter");
  await expect(page.getByText("Needs source check")).toBeVisible();
  await expect(page.getByText("Review open").first()).toBeVisible();
  await page.getByRole("button", { name: "Resolve" }).first().click();
  await expect(page.getByText("Resolved").first()).toBeVisible();

  const suggestionInput = page.locator("input[placeholder='Suggest edit']").first();
  await suggestionInput.fill("Tighten the lead sentence");
  await suggestionInput.press("Enter");
  await expect(page.getByText("Tighten the lead sentence")).toBeVisible();
  await page.getByRole("button", { name: "Accept" }).first().click();
  await expect(page.getByText("accepted").first()).toBeVisible();

  const titleInput = page.locator(".report-editor input[placeholder='Title']").first();
  await titleInput.fill("Smoke Test Title");
  await page.locator("input[placeholder='Example: climate finance']").fill("Smoke Test");
  await page.locator("input[placeholder='Reporter name']").fill("Smoke Reporter");
  await page.locator("input[placeholder='Primary query, long-tail phrase, local keyword']").fill("smoke test keyword");
  await expect(page.locator(".report-preview h2")).toContainText("Smoke Test Title");
  await expect(page.getByText(/Sanitized slug:/)).toContainText("smoke-test-title");
  await expect(page.getByText(/Structured data:/)).toContainText("NewsArticle");

  const [previewPage] = await Promise.all([
    page.context().waitForEvent("page"),
    page.getByRole("button", { name: "Open Public Preview" }).click(),
  ]);
  await previewPage.waitForLoadState("domcontentloaded");
  await expect(previewPage.getByText("Draft Preview").first()).toBeVisible();
  await expect(previewPage.getByRole("heading", { name: "Smoke Test Title" })).toBeVisible();
  await previewPage.close();
  await expect(page.getByText("Preview reviewed").first()).toBeVisible();

  await expect(page.getByText(/Autosave: saved|Autosave: saving|Autosave: scheduled|Autosave: available/i).first()).toBeVisible();

  await page.locator("input[placeholder='Example: Added editor fact-check fixes']").fill("Smoke QA save note");
  await page.getByLabel("Quality Gate Mode").selectOption("advisory");

  await page.getByRole("button", { name: "Save Report" }).click();
  await expect(page.getByText(/issue\(s\) need attention before save/i)).toBeVisible();
  await expect(page.getByText("Category is required.").first()).toBeVisible();
});

test("news editor smoke: create route reuses improved editor shell", async ({ page }) => {
  const token = createAdminToken();
  await page.goto("/");
  await page.evaluate((authToken) => {
    localStorage.setItem("newsToken", authToken);
  }, token);

  await page.goto("/admin/news/create");
  await page.waitForLoadState("domcontentloaded");

  await expect(page.getByRole("heading", { name: "Enterprise News Editor" }).first()).toBeVisible({ timeout: 45000 });
  await expect(page.getByRole("heading", { name: "Editor Health" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Publishing Readiness" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Collaboration + Review Comments" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Media Asset Manager" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save News" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open Public Preview" })).toBeVisible();
  await expect(page.getByText(/Autosave:/).first()).toBeVisible();

  await page.locator(".report-editor input[placeholder='Title']").first().fill("Smoke News Title");
  await expect(page.locator(".report-preview h2")).toContainText("Smoke News Title");

  const [previewPage] = await Promise.all([
    page.context().waitForEvent("page"),
    page.getByRole("button", { name: "Open Public Preview" }).click(),
  ]);
  await previewPage.waitForLoadState("domcontentloaded");
  await expect(previewPage.getByText("Draft Preview").first()).toBeVisible();
  await expect(previewPage.getByRole("heading", { name: "Smoke News Title" })).toBeVisible();
  await previewPage.close();
  await expect(page.getByText("Preview reviewed").first()).toBeVisible();

  await page.getByRole("button", { name: "EditorJS" }).click();
  const modeRow = page.locator(".editor-health-row").filter({ hasText: "Active Mode" });
  await expect(modeRow.locator("strong")).toContainText(/editorjs/i);

  await page.getByRole("button", { name: "Save News" }).click();
  await expect(page.getByText(/issue\(s\) need attention before save/i)).toBeVisible();
  await expect(page.getByText("Category is required.").first()).toBeVisible();
});
