const { test, expect } = require("@playwright/test");

const AUTH = {
  user: { id: 1, name: "Alice", email: "alice@example.com" },
  token: "any-string-is-fine-when-mocking",
};

test.describe("Chart Filters", () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);

    // Mock the API endpoints that dashboard.js calls on load
    await page.route("**/expense", async (route) => {
      const expenses = [
        { id: 1, amount: "12.50", categoryId: 1, date: "2026-02-20T10:00:00.000Z" },
        { id: 2, amount: "30.00", categoryId: 2, date: "2026-02-21T10:00:00.000Z" },
        { id: 3, amount: "8.00", categoryId: 1, date: "2026-02-22T10:00:00.000Z" },
      ];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(expenses),
      });
    });

    await page.route("**/category", async (route) => {
      const categories = [
        { id: 1, name: "Food" },
        { id: 2, name: "Transport" },
      ];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(categories),
      });
    });

    await page.route("**/budget", async (route) => {
      const budgets = [{ id: 1, limitAmount: 200 }];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(budgets),
      });
    });

    // if theme toggle ever calls this
    await page.route("**/profile/preferences", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true }),
      });
    });

    // Inject auth BEFORE page load
    await page.addInitScript(({ user, token }) => {
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("token", token);
    }, AUTH);

    await page.goto("http://localhost:3000/dashboard.html", {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });

    // Make sure dashboard JS ran
    await expect(page.locator("#welcomeMessage")).toContainText("Alice", { timeout: 15000 });
  });

  test("should display chart on dashboard", async ({ page }) => {
    // Your HTML uses id="spendingChart"
    const chart = page.locator("canvas#spendingChart");
    await expect(chart).toBeVisible({ timeout: 15000 });

    const box = await chart.boundingBox();
    expect(box?.width || 0).toBeGreaterThan(0);
  });

  test("should display all 4 filter buttons", async ({ page }) => {
    const periods = ["daily", "weekly", "monthly", "yearly"];
    for (const period of periods) {
      await expect(page.locator(`.filter-btn[data-period="${period}"]`)).toBeVisible({
        timeout: 10000,
      });
    }
  });

  test("clicking filters should switch active state", async ({ page }) => {
    const periods = ["daily", "weekly", "monthly", "yearly"];

    for (const period of periods) {
      await page.click(`.filter-btn[data-period="${period}"]`);
      await expect(page.locator(`.filter-btn.active[data-period="${period}"]`)).toBeVisible();
      await expect(page.locator("canvas#spendingChart")).toBeVisible();
    }
  });
});