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
  return `${header}.${payload}.ai-smoke`;
};

const json = (data, status = 200) => ({
  status,
  contentType: "application/json",
  body: JSON.stringify(data),
});

test.beforeEach(async ({ page }) => {
  await page.route("**/api/ai/editor/generate", (route) =>
    route.fulfill(
      json({
        ok: true,
        task: "generate",
        source: "fallback",
        result: { text: "Generated draft text from AI. Add verified context. Explain what happens next." },
        quota: { day: "2026-05-27", used: 1, limit: 1200 },
      })
    )
  );
  await page.route("**/api/ai/editor/summarize", (route) =>
    route.fulfill(
      json({
        ok: true,
        task: "summarize",
        source: "fallback",
        result: { summary: "AI summary sentence." },
        quota: { day: "2026-05-27", used: 2, limit: 1200 },
      })
    )
  );
  await page.route("**/api/ai/editor/rewrite", (route) =>
    route.fulfill(
      json({
        ok: true,
        task: "rewrite",
        source: "fallback",
        result: { rewritten: "Rewritten text in selected tone." },
        quota: { day: "2026-05-27", used: 3, limit: 1200 },
      })
    )
  );
  await page.route("**/api/ai/editor/grammar", (route) =>
    route.fulfill(
      json({
        ok: true,
        task: "grammar",
        source: "fallback",
        result: {
          correctedText: "This is corrected grammar text.",
          suggestions: ["Fixed spacing", "Added punctuation"],
        },
        quota: { day: "2026-05-27", used: 4, limit: 1200 },
      })
    )
  );
  await page.route("**/api/ai/editor/seo", (route) =>
    route.fulfill(
      json({
        ok: true,
        task: "seo",
        source: "fallback",
        result: {
          metaTitle: "AI SEO Title",
          metaDescription: "AI generated SEO description for this report.",
          focusKeyword: "ai seo keyword",
          slug: "ai-seo-title",
        },
        quota: { day: "2026-05-27", used: 5, limit: 1200 },
      })
    )
  );

  await page.goto("/");
  await page.evaluate((token) => {
    localStorage.setItem("newsToken", token);
  }, createAdminToken());
});

test("report editor AI panel smoke: all actions respond and apply output", async ({ page }) => {
  await page.goto("/admin/reports/create");
  await page.waitForLoadState("domcontentloaded");

  await expect(page.getByRole("heading", { name: "Enterprise Report Editor" }).first()).toBeVisible({ timeout: 45000 });
  await expect(page.getByRole("heading", { name: "AI Writing + Grammar + SEO Assist" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open Command Palette" })).toBeVisible();

  await page.locator(".report-editor input[placeholder='Title']").first().fill("AI Smoke Report");
  await page.locator(".report-editor textarea[placeholder='Summary']").first().fill("Initial summary before AI.");

  const aiCard = page.locator(".report-card").filter({ has: page.getByRole("heading", { name: "AI Writing + Grammar + SEO Assist" }) }).first();
  await aiCard.getByRole("button", { name: "Open Command Palette" }).click();
  await expect(aiCard.getByText("AI Command Palette")).toBeVisible();
  await aiCard.locator("textarea").nth(0).fill("Brief: local council approves a new climate plan.");
  await aiCard.locator("textarea").nth(1).fill("Generate an opening for this report.");
  await aiCard.locator("textarea").nth(2).fill("this is bad grammar text");

  await aiCard.getByRole("button", { name: "Create Article Scaffold" }).click();
  await expect(page.locator("strong", { hasText: /^FACTBOX$/ }).first()).toBeVisible();
  await expect(page.getByText(/Quota /).first()).toBeVisible();
  await aiCard.getByRole("button", { name: "Close Commands" }).click();

  await aiCard.getByRole("button", { name: "Generate Draft" }).click();
  await expect(aiCard.getByText(/Generated draft text from AI/).first()).toBeVisible();

  await aiCard.getByRole("button", { name: "Summarize" }).click();
  await expect(page.locator(".report-editor textarea[placeholder='Summary']").first()).toHaveValue("AI summary sentence.");

  await aiCard.getByRole("button", { name: "Rewrite Tone" }).click();
  await expect(aiCard.getByText("Rewritten text in selected tone.").first()).toBeVisible();

  await aiCard.getByRole("button", { name: "Grammar Check" }).click();
  await expect(aiCard.getByText("This is corrected grammar text.").first()).toBeVisible();

  await aiCard.getByLabel("Apply Mode").selectOption("seo");
  await aiCard.getByRole("button", { name: "SEO Suggest" }).click();
  await expect(page.locator("input[placeholder='SEO Title']")).toHaveValue("AI SEO Title");
  await expect(page.locator("input[placeholder='Example: climate finance']")).toHaveValue("ai seo keyword");

  await page.getByRole("button", { name: "+ Paragraph" }).click();
  const blockAi = page.getByText("Block AI Actions").first().locator("..");
  await blockAi.getByRole("button", { name: "Grammar" }).click();
  await expect(page.getByText("Grammar Suggestions").first()).toBeVisible();
  await page.getByRole("button", { name: "Apply" }).first().click();
  await expect(page.getByText("Grammar Suggestions").first()).not.toBeVisible();
});
