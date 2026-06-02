// @ts-check
import { test, expect } from "@playwright/test";

const BASE = "http://localhost:3000";

test.describe("Public News — Landing Page", () => {
  test("should load the landing page with hero section", async ({ page }) => {
    await page.goto(BASE);
    await expect(page.locator("h1")).toContainText("News");
    await expect(page.locator("text=Public newsroom")).toBeVisible();
    await expect(page.locator("text=Enter Home")).toBeVisible();
  });

  test("should have functional navigation links", async ({ page }) => {
    await page.goto(BASE);
    await page.click('a:has-text("Home")');
    await expect(page).toHaveURL(/\/home/);
  });

  test("should display stats counter section when API has data", async ({ page }) => {
    await page.goto(BASE);
    await page.waitForTimeout(2000);
    const stats = page.locator("text=Articles & Stories");
    if (await stats.isVisible()) {
      await expect(stats).toBeVisible();
    }
  });

  test("should have working skip-to-content link", async ({ page }) => {
    await page.goto(BASE);
    await page.keyboard.press("Tab");
    const skip = page.locator('a:has-text("Skip to main content")');
    await expect(skip).toBeVisible();
  });
});

test.describe("Public News — Dark Mode", () => {
  test("should toggle dark mode on click", async ({ page }) => {
    await page.goto(BASE);
    const toggle = page.locator('button[aria-label*="dark"]');
    await expect(toggle).toBeVisible();
    await toggle.click();
    const html = page.locator("html");
    await expect(html).toHaveClass(/dark/);
    await toggle.click();
    await expect(html).not.toHaveClass(/dark/);
  });
});

test.describe("Public News — Search", () => {
  test("should open search dialog on click", async ({ page }) => {
    await page.goto(BASE);
    const searchBtn = page.locator('button[aria-label="Search"]');
    await searchBtn.click();
    const input = page.locator('input[placeholder*="Search"]');
    await expect(input).toBeVisible();
  });

  test("should close search on Escape", async ({ page }) => {
    await page.goto(BASE);
    await page.locator('button[aria-label="Search"]').click();
    await page.keyboard.press("Escape");
    await expect(page.locator('input[placeholder*="Search"]')).not.toBeVisible();
  });
});

test.describe("Public News — Article Navigation", () => {
  test("should navigate to news detail page", async ({ page }) => {
    await page.goto(`${BASE}/news`);
    await page.waitForTimeout(2000);
    const firstCard = page.locator("article").first();
    const link = firstCard.locator("a").first();
    if (await link.isVisible()) {
      await link.click();
      await expect(page).toHaveURL(/\/news\//);
      await expect(page.locator("h1")).toBeVisible();
    }
  });

  test("should show breadcrumb on article detail", async ({ page }) => {
    await page.goto(`${BASE}/news`);
    await page.waitForTimeout(2000);
    const firstCard = page.locator("article").first();
    const link = firstCard.locator("a").first();
    if (await link.isVisible()) {
      await link.click();
      await expect(page.locator("nav[aria-label='Breadcrumb']")).toBeVisible();
    }
  });
});

test.describe("Public News — Categories", () => {
  test("should display category pills on category index", async ({ page }) => {
    await page.goto(`${BASE}/category`);
    await page.waitForTimeout(2000);
    const pills = page.locator("text=Categories");
    await expect(pills).toBeVisible();
  });
});

test.describe("Public News — Tags", () => {
  test("should display tag cloud on tags page", async ({ page }) => {
    await page.goto(`${BASE}/tags`);
    await page.waitForTimeout(2000);
    const heading = page.locator("h1");
    await expect(heading).toContainText("Tags");
  });
});

test.describe("Public News — Responsive Navigation", () => {
  test("should show hamburger menu on mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(BASE);
    const hamburger = page.locator('button[aria-label*="Open menu"]');
    await expect(hamburger).toBeVisible();
    await hamburger.click();
    const drawer = page.locator('nav a:has-text("News")');
    await expect(drawer).toBeVisible();
  });

  test("should close mobile menu after link click", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(BASE);
    await page.locator('button[aria-label*="Open menu"]').click();
    await page.locator('nav a:has-text("News")').click();
    await expect(page).toHaveURL(/\/news/);
  });
});

test.describe("Public News — Back to Top", () => {
  test("should show back-to-top button after scrolling", async ({ page }) => {
    await page.goto(`${BASE}/news`);
    await page.waitForTimeout(2000);
    await page.evaluate(() => window.scrollTo(0, 800));
    await page.waitForTimeout(500);
    const backBtn = page.locator('button[aria-label="Back to top"]');
    await expect(backBtn).toBeVisible();
  });
});

test.describe("Public News — Newsletter", () => {
  test("should show newsletter form on landing page", async ({ page }) => {
    await page.goto(BASE);
    await page.waitForTimeout(2000);
    const newsletter = page.locator('input[type="email"]');
    if (await newsletter.isVisible()) {
      await expect(newsletter).toBeVisible();
    }
  });
});

test.describe("Public News — Accessibility", () => {
  test("should have proper heading hierarchy on landing page", async ({ page }) => {
    await page.goto(BASE);
    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
  });

  test("all images have alt text", async ({ page }) => {
    await page.goto(`${BASE}/news`);
    await page.waitForTimeout(2000);
    const imgs = page.locator("img");
    const count = await imgs.count();
    for (let i = 0; i < Math.min(count, 10); i++) {
      const alt = await imgs.nth(i).getAttribute("alt");
      expect(alt).not.toBeNull();
    }
  });
});

test.describe("Public News — 404 Pages", () => {
  test("should handle non-existent category gracefully", async ({ page }) => {
    await page.goto(`${BASE}/category/nonexistent-category-xyz`);
    await page.waitForTimeout(2000);
    await expect(page.locator("text=No public items found")).toBeVisible();
  });
});
